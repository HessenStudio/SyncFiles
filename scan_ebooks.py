#!/usr/bin/env python3
import sys
import re
import csv
from pathlib import Path

def main():
    if len(sys.argv) < 2:
        print("Usage: scan_ebooks.py <directory> [--recursive]", file=sys.stderr)
        sys.exit(2)
    
    directory = Path(sys.argv[1])
    recursive = len(sys.argv) > 2 and sys.argv[2] == '--recursive'
    
    if not directory.is_dir():
        print(f"Directory not found: {directory}", file=sys.stderr)
        sys.exit(2)
    
    exts = {'.pdf', '.epub'}
    
    if recursive:
        files = sorted(directory.rglob('*'), key=lambda f: f.name)
        files = [f for f in files if f.is_file() and f.suffix.lower() in exts]
    else:
        files = sorted(directory.iterdir(), key=lambda f: f.name)
        files = [f for f in files if f.is_file() and f.suffix.lower() in exts]
    
    csv_path = directory / 'ebook_rename.csv'
    
    def sort_key(f):
        match = re.match(r'^\s*(\d+)', f.name)
        if match:
            return (0, int(match.group(1)), f.name)
        return (1, 0, f.name)
    
    files.sort(key=sort_key)
    
    with open(csv_path, 'w', encoding='utf-8', newline='') as fh:
        writer = csv.writer(fh)
        writer.writerow(['编号', '文件名'])
        
        for f in files:
            basename = f.name
            match = re.match(r'^\s*(\d+)\s*[｜|]?\s*(.*)$', basename)
            if match:
                number = str(int(match.group(1)))
                name_part = match.group(2)
                filename = name_part if name_part else basename
            else:
                match = re.match(r'^\s*(\d+)\s*(.*)$', basename)
                if match:
                    number = str(int(match.group(1)))
                    name_part = match.group(2)
                    filename = name_part if name_part else basename
                else:
                    number = ''
                    filename = basename
            
            writer.writerow([number, filename])
    
    print(f"Wrote {len(files)} entries to {csv_path}")

if __name__ == '__main__':
    main()