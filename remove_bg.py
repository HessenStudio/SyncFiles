# ~/Apps-Dev/remove_bg.py
import sys
from rembg import remove
from PIL import Image

# 檢查是否有足够的參數（腳本名，輸入路徑，輸出路徑）
if len(sys.argv) != 2:
    print("Usage: python remove_bg.py <input_path>",file=sys.stderr)
    sys.exit(1)

input_path = sys.argv[1]

try:
    input_image = Image.open(input_path)
    output_image = remove(input_image)

    output_image.save(sys.stdout.buffer, 'PNG')
    # 成功執行後，將輸出路徑打印到標準輸出，以便捷徑可以捕獲它
    
except FileNotFoundError:
    print(f"Error: Input file not found at {input_path}", file=sys.stderr)
    sys.exit(1)
except Exception as e:
    print(f"An error occurred: {e}", file=sys.stderr)
    sys.exit(1)