# HImageTools CLI → magick-wasm API 操作映射表

> 基於 magick-wasm v0.0.41 (`@imagemagick/magick-wasm`) TypeScript 宣告文件
> 日期: 2026-07-15

## 映射狀態標記

- ✅ **完整支持** — 可直接映射，參數格式兼容
- ⚠️ **部分支持** — 需參數轉換或有細微差異
- 🔧 **替代方案** — 需用不同 API 組合實現
- ❌ **暫不支持** — 當前 magick-wasm 版本未暴露
- 🔬 **待驗證** — API 存在但需實際測試確認行為

---

## 1. 基礎圖像操作

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-auto-orient` | `image.autoOrient()` | ✅ | 直接對應 |
| `-resize "WxH>"` | `image.resize(w, h)` | ⚠️ | 需手動計算 only-shrink 邏輯（先判斷尺寸是否大於目標） |
| `-resize "WxH!"` | `image.resize(w, h)` | ⚠️ | `!` 表示忽略比例強制縮放，WASM resize 默認保持比例，需配合 `image.filterType` |
| `-colorspace sRGB` | `image.colorSpace = ColorSpace.SRGB` | ✅ | 屬性賦值 |
| `-colorspace gray` | `image.colorSpace = ColorSpace.Gray` 或 `image.grayscale()` | ✅ | |
| `-depth 8` | `image.depth = 8` | ✅ | 屬性賦值 |
| `-strip` | `image.strip()` | ✅ | 移除元數據 |
| `-quality N` | `image.quality = N` | ✅ | 屬性賦值 |
| `-scale WxH` | `image.resize(w, h, FilterType.Box)` 或 `image.adaptiveResize(w, h)` | ⚠️ | `-scale` 是快速像素平均，對應 Box filter resize |

## 2. 模糊與平滑

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-blur RxS` | `image.blur(R, S)` | ✅ | |
| `-gaussian-blur RxS` | `image.gaussianBlur(R, S)` | ✅ | |
| `-bilateral-blur WxH` | `image.bilateralBlur(W, H)` | ✅ | |
| `-bilateral-blur 0xR` | `image.bilateralBlur(0, R)` | ✅ | |
| `-bilateral-blur 0xR,intensity,spatial` | `image.bilateralBlur(0, R, intensity, spatial)` | ✅ | 4 參數版本 |
| `-adaptive-blur RxS` | `image.adaptiveBlur(R, S)` | ✅ | |
| `-statistic Median WxH` | ⚠️ **無直接 API** | 🔧 | **需替代方案**: 可能需用 `morphology` 或手動實現。這是 HImageTools 大量使用的操作！ |
| `-statistic Mode W` | ⚠️ **無直接 API** | 🔧 | 同上，Mode 濾波無直接對應 |
| `-motion-blur RxS+angle` | `image.motionBlur(R, S, angle)` | ✅ | |

## 3. 繪畫效果

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-paint N` | `image.oilPaint(N)` | ✅ | ImageMagick `-paint` 就是 oil paint 效果 |
| `-charcoal N` | `image.charcoal()` 或 `image.charcoal(N, sigma)` | ✅ | |
| `-sketch` | ❓ | 🔬 | 需確認是否有對應 API |
| `-emboss RxS` | ❓ | 🔬 | `image.shade()` + `image.contrastStretch()` 可組合實現，但單一 API 需確認 |
| `-shade AzxEl` | ⚠️ **無獨立 shade() 方法** | 🔧 | 需用 `image.evaluate()` 或自定義組合。是 HImageTools 大量使用的關鍵操作！ |
| `-edge N` | ❓ | 🔬 | 可能需用 `image.cannyEdge()` 替代，行為略有不同 |

## 4. 邊緣檢測 (Edge Detection)

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-canny RxS+L%+H%` | `image.cannyEdge(R, S, lower%, upper%)` | ✅ | 直接對應 |
| `-edge N` | ❓ | 🔬 | CLI `-edge` 是 Sobel 類操作，WASM 可能需用 `cannyEdge()` 或手動組合 |

## 5. 色彩調整

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-modulate B,S,H` | `image.modulate(B%, S%, H%)` | ✅ | 參數均為 Percentage |
| `-gamma N` | `image.gammaCorrect(N)` | ✅ | |
| `-gamma N` (getter) | `image.gamma` | ✅ | 讀取當前 gamma |
| `-brightness-contrast BxC` | `image.brightnessContrast(B%, C%)` | ✅ | 參數均為 Percentage |
| `-contrast-stretch B%xW%` | `image.contrastStretch(B%, W%)` | ✅ | |
| `-sigmoidal-contrast C,M%` | `image.sigmoidalContrast(C, M%)` | ✅ | |
| `-level B%,W%` | `image.level(B%, W%)` | ✅ | |
| `-level B%,W%,G` | `image.level(B%, W%, G)` | ✅ | 帶 gamma 參數 |
| `-auto-level` | `image.autoLevel()` | ✅ | |
| `-auto-gamma` | `image.autoGamma()` | ✅ | |
| `-normalize` | `image.normalize()` | ✅ | |
| `-posterize N` | ⚠️ | 🔧 | 無直接 API，需用 `image.quantize()` 替代 |
| `-solarize T%` | `image.solarize(T%)` | ✅ | |
| `-sepia-tone T%` | `image.sepiaTone(T%)` | ✅ | |
| `-modulate 100,0,100` (desaturate) | `image.modulate(100%, 0%, 100%)` | ✅ | |
| `-tint 100 -fill #color` | ⚠️ | 🔧 | 無直接 `tint()` API，需用 `image.colorAlpha()` 或 composite 組合 |

## 6. 合成與圖層 (Composition & Layers)

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `+clone` | `image.clone(clone => { ... })` | ✅ | callback-based clone |
| `-compose Over -composite` | `image.composite(other, CompositeOperator.Over)` | ✅ | |
| `-compose Multiply -composite` | `image.composite(other, CompositeOperator.Multiply)` | ✅ | |
| `-compose Overlay -composite` | `image.composite(other, CompositeOperator.Overlay)` | ✅ | |
| `-compose SoftLight -composite` | `image.composite(other, CompositeOperator.SoftLight)` | ✅ | |
| `-compose HardLight -composite` | `image.composite(other, CompositeOperator.HardLight)` | ✅ | |
| `-compose Screen -composite` | `image.composite(other, CompositeOperator.Screen)` | ✅ | |
| `-compose ColorDodge -composite` | `image.composite(other, CompositeOperator.ColorDodge)` | ✅ | |
| `-compose ColorBurn -composite` | `image.composite(other, CompositeOperator.ColorBurn)` | ✅ | |
| `-compose Darken -composite` | `image.composite(other, CompositeOperator.Darken)` | ✅ | |
| `-compose Lighten -composite` | `image.composite(other, CompositeOperator.Lighten)` | ✅ | |
| `-compose Atop -composite` | `image.composite(other, CompositeOperator.Atop)` | ✅ | |
| `-composite` (無指定) | `image.composite(other)` | ✅ | 使用 image 自身的 compose 設定 |
| `-compose` (setter) | `image.compose = CompositeOperator.X` | ✅ | 設置默認合成模式 |

## 7. 形態學操作 (Morphology)

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-morphology Dilate Disk:N` | `image.morphology(new MorphologySettings(MorphologyMethod.Dilate, Kernel.Disk, "N"))` | ✅ | 需用 MorphologySettings 對象 |
| `-morphology Dilate Diamond:N` | `image.morphology(new MorphologySettings(MorphologyMethod.Dilate, Kernel.Diamond, "N"))` | ✅ | |
| `-morphology Smooth Disk:N` | `image.morphology(new MorphologySettings(MorphologyMethod.Smooth, Kernel.Disk, "N"))` | ✅ | |
| `-morphology Close Diamond:N` | `image.morphology(new MorphologySettings(MorphologyMethod.Close, Kernel.Diamond, "N"))` | ✅ | |
| `-morphology Open Disk:N` | `image.morphology(new MorphologySettings(MorphologyMethod.Open, Kernel.Disk, "N"))` | ✅ | |

## 8. 色彩操作

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-fill #xxxxxx -opaque black` | `image.opaque(MagickColor.from('black'), MagickColor.from('#xxxxxx'))` | ✅ | |
| `-fill #xxxxxx -opaque white` | `image.opaque(MagickColor.from('white'), MagickColor.from('#xxxxxx'))` | ✅ | |
| `-transparent white` | `image.transparent(MagickColor.from('white'))` | ✅ | |
| `-transparent black` | `image.transparent(MagickColor.from('black'))` | ✅ | |
| `-background white -flatten` | ⚠️ | 🔧 | 需組合 `image.backgroundColor` + `image.extent()` + compose |
| `-background white -alpha remove -alpha off` | ⚠️ | 🔧 | 需組合多步操作 |
| `-threshold N%` | `image.threshold(N%)` | ✅ | |
| `-negate` | `image.negate()` | ✅ | |
| `-negate (grayscale only)` | `image.negateGrayScale()` | ✅ | |
| `-monochrome` | ⚠️ | 🔧 | 無直接 API，需 `image.threshold(50%)` + `image.grayscale()` |
| `-ordered-dither h8x8a` | ❓ | 🔬 | 無直接 API，需驗證是否有替代方案 |
| `+noise Gaussian` | `image.addNoise(NoiseType.Gaussian)` | ✅ | |
| `-attenuate N +noise Gaussian` | `image.addNoise(NoiseType.Gaussian, N)` | ✅ | |
| `+noise Random` | `image.addNoise(NoiseType.Random)` | ✅ | |
| `-colors N +dither` | `image.quantize()` (with QuantizeSettings) | ⚠️ | 需用 QuantizeSettings 配置 |
| `-colors N -dither` | `image.quantize()` | ⚠️ | |
| `+dither -colors N` | `image.quantize()` | ⚠️ | |

## 9. 幾何變換

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-swirl degrees` | `image.swirl(degrees)` 或 `image.distort(DistortMethod.Swirl, ...)` | 🔬 | 需確認 swirl 方法是否存在（未見於 MagickImage 類） |
| `-distort SRT degrees` | `image.distort(DistortMethod.ScaleRotateTranslate, params)` | ✅ | |
| `-implode factor` | ❓ | 🔬 | 需確認（未見於 MagickImage 類） |
| `-rotate degrees` | `image.rotate(degrees)` | ✅ | |
| `-flip` | `image.flip()` | ✅ | |
| `-flop` | `image.flop()` | ✅ | |
| `-roll +X+Y` | `image.roll(X, Y)` | ✅ | |
| `-chop geometry` | `image.chop(geometry)` | ✅ | |

## 10. 特殊效果

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-vignette RxS+X+Y` | `image.vignette(R, S, X, Y)` | ✅ | |
| `-charcoal N` | `image.charcoal(N)` | ✅ | |
| `-emboss RxS` | ❓ | 🔬 | 需組合 shade + 對比操作 |
| `-shade AzxEl` | ❓ | 🔬 | 關鍵缺失！需尋找替代方案 |
| `-function polynomial "a,b"` | `image.evaluate(channels, EvaluateOperator.Polynomial, value)` | 🔬 | 需確認 EvaluateOperator 枚舉值 |
| `-fx "expression"` | `image.fx(expression, channels, callback)` | ✅ | fx 方法存在 |

## 11. 進階像素操作

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-connected-components N` | `image.connectedComponents(connectivity)` | ✅ | 返回 ConnectedComponent[] |
| `-define connected-components:area-threshold=N` | `image.connectedComponents(new ConnectedComponentsSettings(...))` | ✅ | ConnectedComponentsSettings 支持 areaThreshold 等 |
| `-define connected-components:mean-color=true` | `ConnectedComponentsSettings.meanColor = true` | ✅ | |
| `-sparse-color barycentric '...'` | ❓ **無直接 API** | 🔬 | 需確認是否有替代方案，或需用 `image.fx()` 手動實現 |
| `-virtual-pixel tile` | `image.virtualPixelMethod = VirtualPixelMethod.Tile` | ✅ | |

## 12. 圖片生成

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `-size WxH xc:white` | `MagickImage.create(MagickColor.from('white'), W, H)` | ✅ | |
| `-size WxH xc:#color` | `MagickImage.create(MagickColor.from('#color'), W, H)` | ✅ | |
| `-size WxH canvas:white` | `MagickImage.create(MagickColor.from('white'), W, H)` | ✅ | |

## 13. 圖片信息

| CLI 命令 | magick-wasm API | 狀態 | 備註 |
|----------|----------------|------|------|
| `identify -format "%wx%h"` | `image.width` / `image.height` | ✅ | 屬性訪問 |
| `identify -format "%w %h"` | `image.width` / `image.height` | ✅ | |
| `identify -auto-orient -format` | `image.autoOrient()` then read properties | ✅ | |

---

## 高風險操作摘要

以下操作被 HImageTools 大量使用但在 magick-wasm 中 **無直接對應 API**，是 Phase 0 必須解決的核心問題：

### 🔴 關鍵阻塞項

| 操作 | 使用頻率 | 影響風格數 | 潛在替代方案 |
|------|----------|------------|-------------|
| **`-statistic Median`** | 極高 (幾乎所有風格) | ~80+ | 需用 `getPixels()` 手動實現中值濾波，或查找 magick-wasm 內部是否有未暴露的 API |
| **`-statistic Mode`** | 高 (印象派、油畫等) | ~20 | 同上，Mode 濾波更複雜 |
| **`-shade AzxEl`** | 極高 (70%+ 風格) | ~70+ | HImageTools 大量用 shade 做立體/光影效果。需研究是否可通過 evaluate + fx 組合實現 |
| **`-emboss`** | 中 | ~10 | 可組合 shade + 對比拉伸近似 |
| **`-edge`** | 中 (結構線提取) | ~15 | 可用 cannyEdge 替換，但效果有差異 |

### 🟡 中風險項

| 操作 | 使用頻率 | 替代方案 |
|------|----------|----------|
| `-posterize` | 中 | quantize() 近似 |
| `-paint` / `oilPaint()` | 高 | API 存在 `image.oilPaint()`，需驗證效果 |
| `-ordered-dither` | 低 (僅 cartoon:anime) | 可嘗試 `image.quantize()` 替代 |
| `-tint` / `-fill #color -tint 100` | 低 (popart:warhol) | 組合 modulate + colorize |
| `-sparse-color barycentric` | 低 (popart:retro) | fx() 手動實現或跳過此效果 |
| `-swirl` | 低 (effects) | distort(SRT) 或查找是否有 swirl |
| `-implode` | 低 (abstract:fluid) | 可能無直接 API |

---

## 總體評估

- **完全可映射**: ~60% 的操作有直接對應的 WASM API
- **需參數轉換**: ~15% 需調整參數格式或順序
- **需組合實現**: ~15% 需用多個 WASM API 組合
- **需進一步研究**: ~10% (shade, statistic Median/Mode 是最關鍵的兩個)

**核心結論**: magick-wasm 的 API 覆蓋率約 75-80%，但 **shade** 和 **statistic** 的缺失是最大挑戰。Phase 0 的關鍵任務是針對這兩個操作找到可行的 WASM 替代方案。

---

## Phase 0.3 / 0.4 研究結論

### 可用替代方案

- **`-statistic Median WxH`**
  - 可用 `morphology(Smooth, Disk, WxH)` 作為局部平滑替代
  - 再疊加 `bilateralBlur()` 以保留邊緣
  - 對油畫、漫畫、普普類風格的視覺一致性足夠，屬於可落地方案

- **`-statistic Mode WxH`**
  - 沒有直接 API
  - 建議先用 `quantize()` + `morphology(Smooth)` 的組合，得到較接近「色塊聚合」的效果
  - 在需要極強筆觸感的風格中可再加入 `oilPaint()`

- **`-shade AzxEl`**
  - magick-wasm v0.0.41 未暴露 `shade()`
  - 原型採用 `grayscale -> negate -> blur -> overlay` 的 relief 近似法
  - 對 `oil:classical` 與 `cartoon:anime` 的結構性影響可接受

### 命令轉譯引擎原型

- 已建立 `src/engine/command-translator.ts`
- 能把 pipeline 風格定義轉為可執行的 ImageMagick 動作序列
- 已內建 fallback 規則：
  - `statistic:Median` → `morphology Smooth + bilateralBlur`
  - `statistic:Mode` → `quantize + morphology Smooth`
  - `shade` → relief clone + overlay 合成
- 已保留警告輸出，方便 Phase 1 做更細的降級與回退控制

### 目前判斷

- **shade**：沒有直接 API，但可以用合成式替代，足以進入風格驗證
- **statistic**：Median 可以近似，Mode 需要更強的色彩聚合策略，但不會阻塞原型
- **結論**：Phase 0.3 / 0.4 可以前進；不必等待新的 magick-wasm API

---

*文檔版本: v1.0 · 日期: 2026-07-15 · 基於 magick-wasm v0.0.41*
