# ImageMagick 腳本批量下載工具說明

本工具用於根據 ImageMagick 腳本清單自動生成下載連結，並將所有腳本批量下載至本地目錄。

## 1. 規則說明
*   **輸入文件**: `~/Downloads/script_list.txt` (格式為 `名稱 --- 描述`)。
*   **URL 格式**: `https://www.fmwconcepts.com/imagemagick/downloadcounter.php?scriptname=[name]&dirname=[name]`。
*   **下載路徑**: `~/Downloads/ImageMagick/`。
*   **URL 清單**: 生成的清單保存於 `~/Downloads/generated_urls.txt`。

## 2. 核心代碼實現

### 2.1 URL 生成 (Python)
使用 Python 提取每行首個單詞作為 `[name]` 並填充模板：
```python
import os
input_path = os.path.expanduser('~/Downloads/script_list.txt')
output_url_path = os.path.expanduser('~/Downloads/generated_urls.txt')
names = []
with open(input_path, 'r') as f:
    for line in f:
        line = line.strip()
        if line:
            name = line.split()[0] # 提取每行第一個單詞
            names.append(name)

with open(output_url_path, 'w') as f:
    for name in names:
        url = f'https://www.fmwconcepts.com/imagemagick/downloadcounter.php?scriptname={name}&dirname={name}'
        f.write(url + '\n')
```

### 2.2 批量下載 (Bash)
使用 `curl` 遍歷清單進行下載：
```bash
while read name; do
    url="https://www.fmwconcepts.com/imagemagick/downloadcounter.php?scriptname=$name&dirname=$name"
    echo "正在下載: $name ..."
    curl -sL "$url" -o "$HOME/Downloads/ImageMagick/$name"
done < <(awk '{print $1}' ~/Downloads/script_list.txt | grep -v '^$')
```

## 3. 執行指令
您可以直接運行保存在 `~/Apps-Dev/download_imagemagick_scripts.sh` 的整合腳本：
```bash
bash ~/Apps-Dev/download_imagemagick_scripts.sh
```

## 4. 注意事項
*   **權限**: 下載完成後，若要運行這些 ImageMagick 腳本，通常需要賦予執行權限：`chmod +x ~/Downloads/ImageMagick/*`。
*   **依賴**: 這些腳本通常依賴於本地安裝的 `imagemagick`。 
