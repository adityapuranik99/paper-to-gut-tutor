---
schema_version: 1
paper_id: 1706-03762
title: Attention Is All You Need
---

## 0. Fingerprint

- **Title:** Attention Is All You Need
- **Authors:** Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin
- **Year:** 2017, **Venue:** NeurIPS
- **arXiv:** 1706.03762
- **Problem:** Learn to map variable-length input sequences to variable-length output sequences (sequence-to-sequence transduction) without recurrence or convolution.
- **Contributions:**
  - The Transformer architecture — based entirely on attention mechanisms
  - SOTA on WMT 2014 EN-DE (28.4 BLEU) and EN-FR (41.0 BLEU)
  - Trains significantly faster (3.5 days on 8 GPUs vs weeks for RNNs)
  - Multi-head attention and scaled dot-product attention as core primitives
  - Sinusoidal positional encoding to inject sequence order
- **What's actually new:** Removing recurrence entirely and relying solely on attention. Individual pieces (attention, residuals, layer norm, encoder-decoder) existed. The architecture and the insight that recurrence is unnecessary are the contributions.

## 1. Problem Framing

- **Task:** Source sequence x = (x_1,...,x_n) → target sequence y = (y_1,...,y_m). Variable-length both sides.
- **Non-trivial because:** Long-range dependencies (y_m may depend on x_1), variable length alignment, autoregressive generation at inference.
- **RNNs fail:** O(n) serial steps, information bottleneck through fixed-width hidden state, vanishing/diluted gradients over long sequences, can't parallelize training.
- **CNNs fail:** Need O(n/k) or O(log_k(n)) layers for distant positions. Better parallelism but expensive depth for long-range.
- **Constraints:** Handle 100+ token sequences efficiently, parallelize on GPU, maintain autoregressive property at decode time, match heavily-tuned RNN+attention systems.
- **Hidden assumptions:** BPE tokenization, positional info sufficient via fixed sinusoidal, large training data (4.5M-36M pairs), label smoothing is quietly critical.

## 2. Method Breakdown

**Architecture:** Encoder-decoder, each with N=6 layers. Every sublayer wrapped in residual + LayerNorm.

**Encoder layer:** Self-attention → FFN. Each source token attends to all source tokens.

**Decoder layer:** Masked self-attention → Cross-attention (Q from decoder, K/V from encoder) → FFN. Causal mask blocks future positions.

**Scaled Dot-Product Attention:**
Attention(Q,K,V) = softmax(QK^T / sqrt(d_k)) V
- Q: queries (B, h, T_q, d_k), K: keys (B, h, T_kv, d_k), V: values (B, h, T_kv, d_v)
- sqrt(d_k) scaling prevents softmax saturation when d_k is large

**Multi-Head Attention:** Split d_model=512 into h=8 heads of d_k=d_v=64. Each head learns different relationship types. Concatenate + project via W_O. Same total compute as single-head.

**FFN:** Position-wise, two linear layers with ReLU: 512→2048→512. Applied independently per position. Where per-token "thinking" happens.

**Positional Encoding:** Sinusoidal, added to embeddings. PE(pos,2i) = sin(pos/10000^(2i/d_model)). Different frequencies per dimension. Allows learning relative positions.

**Tensor shapes:** Input (B,S) → Embed (B,S,512) → Per-head Q,K,V (B,8,S,64) → Attn scores (B,8,S,S) → Output (B,S,512) → FFN mid (B,S,2048) → FFN out (B,S,512) → Final logits (B,T,vocab_size).

**Compute hotspot:** Self-attention is O(S^2 * d) — quadratic in sequence length. FFN is O(S * d * d_ff) — linear in S but large constant.

**Training:** Adam (beta1=0.9, beta2=0.98), warmup LR schedule (4000 steps), dropout=0.1, label smoothing eps=0.1, ~25K tokens/batch, 8 P100 GPUs, 3.5 days.

**Inference:** Autoregressive, beam search (beam=4, length penalty alpha=0.6), checkpoint averaging (last 5-20).

## 3. Math & Derivation

**Optimization lens:** RNNs have O(n) gradient path — signal from position 1 to position n passes through n-1 gates. Self-attention gives O(1) path — direct connection regardless of distance. Shorter paths = easier gradient flow = better optimization of long-range dependencies.

**Information lens:** RNN hidden state is a fixed-width bottleneck — all information compressed into d dimensions. Self-attention gives direct access to all value vectors — no lossy compression. Tradeoff: loses sequential order (permutation equivariant), must add it back via positional encodings. Also loses locality bias — must learn from data what CNNs/RNNs get structurally.

**Systems lens:** The entire self-attention computation is two batched matmuls — fully parallelizable on GPU. RNNs need S sequential matmuls. This is the difference between 3.5 days and weeks on 2017 hardware. Cost: O(S^2) memory and compute, which becomes the bottleneck for long sequences (spawning FlashAttention, sparse attention, linear attention, SSMs).

Multi-head attention as subspace decomposition: 8 independent 64-dim subspaces each learning different attention patterns. Strictly more expressive than single-head (one softmax can't represent multiple sharp patterns simultaneously).

## 4. Toy Example

**Setup:** d_model=4, h=2, d_k=d_v=2, d_ff=8, 1 layer each, vocab=8 tokens.
**Task:** "the cat sat" → "le chat"

Walked through: embedding lookup → positional encoding addition → Q,K,V projection → scaled dot-product → softmax weights → weighted value sum → residual + layernorm → FFN → decoder with causal mask → cross-attention → final linear + softmax → loss.

**5 Sanity checks:**
1. Attention weights sum to 1 per row
2. Causal mask blocks future (zero out last token, earlier outputs unchanged)
3. Positional encoding changes output (shuffle tokens → different output)
4. All parameters have non-zero gradients after backward
5. Overfit single batch in 200 steps (loss → ~0)

**5 Bug smells:**
1. NaN loss → missing sqrt(d_k) scaling or LR too high without warmup
2. Loss stuck at ln(vocab_size) → model not learning, check LR or label shift
3. All heads identical → bad initialization or W_O collapsing
4. BLEU=0 despite low train loss → decoding is teacher-forced not autoregressive
5. Sequences always/never end → EOS not in targets or loss not computed over it

## 5. Implementation Blueprint

**Core modules:** Embedding, PositionalEncoding (fixed sinusoidal), ScaledDotProductAttention, MultiHeadAttention (W_Q, W_K, W_V, W_O), FFN (512→2048→512+ReLU), TransformerEncoderLayer, TransformerDecoderLayer, Transformer.

**Key details:**
- Embeddings scaled by sqrt(d_model) before adding PE
- Shared weights: source embed = target embed = pre-softmax linear
- Label smoothed cross-entropy (eps=0.1)
- Warmup LR: d_model^(-0.5) * min(step^(-0.5), step * warmup^(-1.5))
- Teacher forcing: tgt_input = tgt[:,:-1], tgt_label = tgt[:,1:]

**Parameters:** Base model ~65M. 6 encoder layers (19M), 6 decoder layers (25M), shared embeddings (19M).

**Milestones:**
- M1: Data loader + BPE + baseline (untrained model, verify shapes)
- M2: Core model forward pass (all modules, shape-check)
- M3: Loss + training step (overfit single batch)
- M4: Reproduce key metric (target 25+ BLEU on EN-DE)
- M5: Ablations (heads, d_ff, label smoothing)

## 6. Failure Modes

**What supports the claims:** BLEU on two standard benchmarks, training cost comparison (Table 3), systematic ablation table varying h/d_k/d_model/d_ff/dropout.

**Missing comparisons:** No equal-compute-budget comparison, no low-resource settings (36M pairs is huge), no long-sequence tests (all <200 tokens), aggressive dropout=0.3 for big model suggests overfitting risk.

**Dataset-specific concerns:** Shared BPE vocab works for EN-DE/FR but may not for distant language pairs. Sinusoidal PE sufficient at these lengths but not for longer sequences. Label smoothing helps MT (multiple valid translations) but may not help unambiguous tasks.

**Essential ablations to replicate:** Number of heads, with/without PE, with/without label smoothing, causal mask ablation, single-batch overfit.

**Expected failures:** OOM at S>1024 (quadratic attention), poor generalization on small datasets (no inductive bias), training divergence without warmup, overfitting without dropout, garbage generation if teacher forcing used at inference.

## 7. Evaluation Notes

Blog article written as Conceptual Explainer using Problem-Solution Cascade structure. Title: "What the Transformer Actually Computes (And Why It Won)". 7 sections building from RNN failures → self-attention → multi-head → architecture → positional encoding → O(n^2) cost → training recipe → why it won. Promo post and 5 diagram specs generated.

## 8. Teach-Back Summary

The Transformer replaces all recurrence with self-attention — every position connects to every other in O(1) via learned Q/K/V projections. Multi-head attention partitions this into parallel subspaces for different relationship types. The architecture is just two operations repeated (attention + FFN) with residual connections. Positional encodings restore sequence order lost by the permutation-equivariant attention. The O(S^2) cost is the fundamental tradeoff — acceptable at practical lengths, dominant at long sequences. The design won because it aligned what the math needs (global information flow) with what GPUs provide (parallel matmuls). Training details (warmup, label smoothing, weight sharing, checkpoint averaging) are quietly load-bearing.
