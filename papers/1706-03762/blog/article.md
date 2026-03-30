# What the Transformer Actually Computes (And Why It Won)

Every foundation model you use today — GPT, Claude, Gemini, LLaMA — runs on the same architecture. It was introduced in a 2017 paper with a deceptively casual title: "Attention Is All You Need."

Most ML practitioners know the Transformer exists. Fewer have actually read the paper. Even fewer can explain *why* self-attention replaced recurrence, what the model actually computes at each step, and what tradeoff made this design the one that scaled to everything.

This article walks through the Transformer from first principles. Not a summary — a derivation.

[IMAGE: High-level Transformer encoder-decoder architecture diagram showing the full data flow from input tokens through encoder stack, cross-attention bridge, decoder stack, to output probabilities]

## RNNs Have a Bottleneck, and It's Fatal

To understand why the Transformer exists, you need to understand what it replaced.

An RNN processes a sequence one token at a time. Hidden state h_t depends on h_{t-1}, which depends on h_{t-2}, all the way back. To translate a sentence, every word's meaning must be compressed through this chain of hidden states — a fixed-width vector of, say, 512 dimensions.

That's a **bottleneck**. The information from word 1 must survive through 50, 100, or 200 sequential compression steps to reach the end of the sentence.

LSTMs and GRUs add gating mechanisms to help information persist. But they don't eliminate the problem — they just slow the decay. By the time you're 100 tokens in, early information is diluted.

This creates two failures:

**Training is slow.** Every hidden state depends on the previous one. You can't parallelize across sequence positions. On a GPU designed to execute thousands of operations simultaneously, you're stuck doing them one at a time.

**Long-range dependencies are hard to learn.** Gradients flowing from token 100 back to token 1 pass through 99 multiplicative gates. Even with perfect gating, the optimization landscape becomes poorly conditioned. The model *can* theoretically learn long-range patterns, but the optimizer struggles to find them.

CNNs (ConvS2S, ByteNet) partially fix the parallelism problem — convolutions operate in parallel. But connecting distant positions requires stacking O(n/k) layers, where k is the kernel size. Long-range still means deep networks.

The question becomes: can you connect every position to every other position in a single operation?

## Self-Attention Connects Everything in One Step

Here's the core idea. For each position in the sequence, compute three vectors:

- A **query** (what am I looking for?)
- A **key** (what do I have to offer?)
- A **value** (the actual content I carry)

Then: every position compares its query against every other position's key. The comparison scores become weights. Each position's output is a weighted sum of all values.

The formula:

**Attention(Q, K, V) = softmax(QK^T / sqrt(d_k)) V**

That's it. Every position talks to every other position. The path length between any two tokens — whether they're 1 apart or 500 apart — is **O(1)**. One matrix multiplication. No chain. No bottleneck.

The sqrt(d_k) scaling is a subtle but critical detail. Without it, when d_k is large, the dot products grow large in magnitude. Large dot products push softmax into extremely peaked regions where gradients vanish. Dividing by sqrt(d_k) keeps the variance at 1.0, keeping softmax in a regime where it can actually learn.

[IMAGE: Comparison diagram showing information flow paths: RNN with O(n) sequential chain, CNN with O(n/k) layered path, and Self-Attention with O(1) direct connection between any two positions]

## Multi-Head Attention: Don't Average Your Relationship Types

A single attention operation computes one set of weights — one way of deciding "who should I pay attention to."

But tokens relate to each other in multiple ways simultaneously. "The cat sat on the mat" — "sat" relates to "cat" syntactically (subject-verb), to "on" sequentially (adjacent words), and to "mat" semantically (the action involves the surface).

One softmax distribution can't represent multiple sharp attention patterns at once. It produces one probability distribution. If you need to attend strongly to both "cat" and "mat" for different reasons, a single head must compromise.

**Multi-head attention** splits the 512-dimensional space into 8 independent 64-dimensional subspaces. Each **head** gets its own query, key, and value projections. Each head learns a different type of relationship.

Head 1 might learn syntactic dependencies. Head 4 might learn positional adjacency. Head 7 might learn semantic similarity. They operate in parallel, then concatenate their outputs and project back to 512 dimensions.

The cost? Exactly the same as single-head attention with the full dimensionality. You're partitioning compute, not adding it. Eight heads with d_k=64 costs the same as one head with d_k=512. But the expressiveness is strictly greater.

## The Transformer Is a Repeating Pattern of Two Operations

Strip away the details and the Transformer is remarkably simple. It's two operations, repeated:

**1. Attention** — mix information *across* positions (figure out context)

**2. Feed-forward network** — process each position *independently* (think about what you've gathered)

Each operation is wrapped in a residual connection and layer normalization:

```
output = LayerNorm(x + Sublayer(x))
```

The residual connection means the model can always preserve the original signal — the sublayer only needs to learn the *delta*. Layer normalization keeps activations stable across layers.

Stack 6 of these (attention + FFN) blocks, and you have the encoder. Stack 6 more with an extra cross-attention step (decoder attends to encoder output), and you have the decoder.

### What the encoder computes

Each source token starts as an embedding. Layer by layer, each position's representation incorporates context from every other position. By layer 6, each position's vector is no longer "the word 'cat'" — it's "the word 'cat' in this specific sentence, having gathered information from every other word."

### What the decoder computes

Same idea, but with a constraint: each target position can only attend to previous target positions (causal mask). It also attends to the full encoder output via cross-attention — this is how the decoder "reads" the source sentence.

### The feed-forward network is where the thinking happens

This is underappreciated. The FFN expands each position from 512 to 2048 dimensions (4x), applies ReLU, and compresses back. It's applied independently to each position — same weights, every position.

Attention gathers information. The FFN processes it. Recent interpretability work suggests FFN layers store factual knowledge as key-value memories. The 4x expansion gives the model capacity to represent complex per-token computations.

[IMAGE: Single Transformer block diagram showing: Input -> Multi-Head Attention -> Add and LayerNorm -> Feed-Forward Network -> Add and LayerNorm -> Output, with residual arrows around each sublayer]

## Position Matters — But the Model Doesn't Know That

Self-attention is **permutation-equivariant**. Shuffle the input tokens, shuffle Q, K, V correspondingly, and you get the same output (shuffled). The model literally cannot tell "the cat sat" from "sat cat the."

This is the price of removing recurrence: you lose sequential order for free. You have to add it back explicitly.

The paper uses **sinusoidal positional encodings**:

```
PE(pos, 2i)   = sin(pos / 10000^(2i/d_model))
PE(pos, 2i+1) = cos(pos / 10000^(2i/d_model))
```

Each dimension oscillates at a different frequency. Low dimensions change rapidly (encoding local position). High dimensions change slowly (encoding global position). The encoding is *added* to the token embedding, not concatenated — so it doesn't increase dimensionality.

Why sinusoidal instead of learned? The paper tested both — nearly identical results. Sinusoidal has a nice theoretical property: PE(pos+k) can be expressed as a linear function of PE(pos), which means the model can learn to attend to relative positions. In practice, later work (rotary embeddings, ALiBi) found better approaches for longer sequences. But at the lengths in this paper (50-100 tokens), sinusoidal works fine.

## The Real Cost: O(n^2)

There's no free lunch.

Self-attention computes all pairwise interactions between positions. For a sequence of length S, that's S^2 attention scores per head per layer.

At S=512 (typical for the paper's translation task): 262,144 scores. Fine.

At S=4,096: 16.7 million scores. Getting expensive.

At S=65,536 (a book): 4.3 billion scores. Infeasible.

This quadratic cost is why an entire subfield of "efficient attention" emerged after this paper. FlashAttention computes the same math with better memory access patterns. Sparse attention (Longformer, BigBird) restricts which pairs interact. Linear attention approximates softmax with kernels. State-space models (Mamba) return to O(n) with different recurrence.

But here's the key insight: **the Transformer won despite this cost, not because the cost doesn't matter, but because the parallelism win at practical sequence lengths overwhelmed it.** Training on 8 P100 GPUs, the Transformer finished in 3.5 days. Comparable RNN models took weeks. The raw computation per step is higher, but every step runs in parallel.

## The Training Recipe Has Quiet Details That Matter

The architecture gets the glory. But several training decisions are load-bearing:

### The warmup schedule

```
lr = d_model^(-0.5) * min(step^(-0.5), step * warmup^(-1.5))
```

Learning rate ramps linearly for 4,000 steps, then decays as the inverse square root of the step number. Early in training, the Q/K projections are random — attention patterns are meaningless. A high learning rate would push the model into unstable regions. Warmup lets the projections organize before you push hard.

### Label smoothing

Instead of training against hard one-hot targets, they use epsilon=0.1 label smoothing. The true token gets probability 0.9, and 0.1 is spread across all other tokens.

This *hurts* perplexity (the model becomes less confident on individual tokens) but *helps* BLEU score (generation quality). Why? Because BLEU measures whether the right tokens appear in the right order across a sentence. A slightly less confident model produces more diverse beam search candidates, which often finds better overall translations.

### Weight sharing

The source embedding, target embedding, and the final pre-softmax linear layer all share the same weight matrix (scaled by sqrt(d_model)). This ties ~19M parameters together, acting as implicit regularization and saving memory. The paper doesn't ablate this, but it's quietly important.

### Checkpoint averaging

The reported numbers average the last 5-20 checkpoints. This is a free 0.5-1.0 BLEU improvement. The averaged model sits in a wider minimum of the loss landscape, which generalizes better.

## Why This Design Won

The Transformer didn't do anything an RNN couldn't theoretically represent. It did the same thing in a way that:

**1. GPUs could actually execute fast.** The entire computation is batched matrix multiplications — the operation GPUs are literally designed for.

**2. Optimizers could actually train.** O(1) path length means gradients flow cleanly across any distance. No vanishing gradient problem across sequence length.

**3. It scaled.** More layers, more heads, more data — all translated to better performance. RNNs hit diminishing returns much earlier because of the sequential bottleneck.

The 2017 bet was: "GPUs are fast at matmuls, and we have enough data that the lack of inductive bias won't matter." That bet was spectacularly correct — not just for translation, but for language modeling (GPT), understanding (BERT), vision (ViT), protein folding (AlphaFold), and everything else.

The Transformer is the rare architecture that's both theoretically clean and practically dominant. It's two operations — attention and feed-forward — repeated with residual connections. No gating. No recurrence. No convolution. Just matrix multiplications, softmax, and ReLU, stacked deep.

That simplicity is its greatest strength. It's why the same architecture, with minimal modifications, powers systems from 100M to 1T+ parameters, across text, images, audio, and code.

[IMAGE: Timeline showing Transformer's expansion from 2017 MT to 2018 BERT/GPT to 2020 ViT to 2023 multimodal foundation models, illustrating one architecture scaling across domains]

---

The Transformer didn't win because attention is magic. It won because it aligned what the math needs (global information flow) with what the hardware provides (parallel matrix multiplication). Every other architecture was fighting one or the other.

---

## Promotional Post

The 2017 Transformer paper didn't invent attention. It asked a simpler question: what if we throw away everything else?

No recurrence. No convolution. Just attention + feed-forward, repeated 6 times.

I broke down what it actually computes, why the design choices matter, and the one tradeoff that spawned an entire subfield.

Full article:
