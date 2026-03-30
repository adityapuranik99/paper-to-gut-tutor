# Diagram Specs

Paper: Attention Is All You Need (1706-03762)

## Required Diagrams

1. [IMAGE: High-level Transformer encoder-decoder architecture diagram showing the full data flow from input tokens through embedding + positional encoding, encoder stack (6 layers), cross-attention bridge, decoder stack (6 layers), linear + softmax to output probabilities. Show the residual connections and layer norm wrapping each sublayer.]

2. [IMAGE: Comparison diagram showing information flow paths between positions in three architectures side by side: RNN with O(n) sequential chain (arrows through each hidden state), CNN with O(n/k) layered path (kernel windows stacking up), and Self-Attention with O(1) direct connection (every position connected to every other in one step). Use color to highlight the path from position 1 to position n.]

3. [IMAGE: Single Transformer block diagram showing the two-sublayer pattern: Input -> Multi-Head Attention -> Add & LayerNorm -> Feed-Forward Network (512 -> 2048 -> 512) -> Add & LayerNorm -> Output. Show residual arrows bypassing each sublayer. Label tensor shapes at each stage: (B, S, 512) throughout.]

4. [IMAGE: Multi-head attention detail diagram. Show input (B, S, 512) being projected by W_Q, W_K, W_V into 8 parallel heads of (B, S, 64). Show the scaled dot-product attention computation within one head (QK^T / sqrt(d_k) -> softmax -> weighted V). Show concatenation of 8 heads back to (B, S, 512) via W_O projection.]

5. [IMAGE: Timeline showing Transformer's expansion across domains: 2017 Machine Translation (original paper) -> 2018 Language Understanding (BERT) + Language Generation (GPT) -> 2020 Vision (ViT) -> 2021 Protein (AlphaFold) -> 2023 Multimodal Foundation Models (GPT-4, Gemini). One architecture, many domains.]
