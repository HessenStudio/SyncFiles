GEMINI.md
 项目回顾:
   - 我们创建了一个位于 /Users/tesla/Apps-Dev/chart-generator 的Python图表生成工具。
   - 它最初是一个基于Web的应用，用户可以粘贴数据生成图表。
   - 后来，我们将其修改为可直接粘贴并执行Matplotlib Python代码来生成图表，解决了边距和标签遮擋的问题。
   - 最終，我們還創建了一個可直接在終端運行的Python腳本 code_to_copy.py。
   - **2026-05-15 更新**：大幅增強了 Web 介面。
     - 在「Form Mode」中增加了樣式控制（顏色、標記、線條樣式、格線）。
     - 新增了「箱型圖 (Box Plot)」類型支持。
     - 優化了生成的 Python 代碼結構，包含圖表大小、字體加粗等屬性。
     - 表單現在會自動填充範例數據，提升使用效率。

  未來計劃:
   - 支持 CSV 檔案上傳並自動解析為圖表數據。
   - 增加更多交互式樣式（如主題選取：dark_background, ggplot 等）。
   - 加入數據導出功能（導出為 CSV 或 Excel）。
   - 整合 Seaborn 以提供更美觀的統計圖表。