#!/usr/bin/env python3
import sys
import csv
import re
from pathlib import Path

def extract_file_number(filename):
    match = re.match(r'^\s*(\d+)\s*[｜|]?\s*', filename)
    if match:
        return int(match.group(1))
    return None

def build_file_index(directory):
    exts = {'.pdf', '.epub'}
    index = {}
    for f in directory.iterdir():
        if f.is_file() and f.suffix.lower() in exts:
            num = extract_file_number(f.name)
            if num is not None:
                if num not in index:
                    index[num] = f
    return index

def main():
    if len(sys.argv) < 2:
        print("Usage: rename_ebooks.py <directory> [--dry-run]", file=sys.stderr)
        sys.exit(2)
    
    directory = Path(sys.argv[1])
    dry_run = len(sys.argv) > 2 and sys.argv[2] == '--dry-run'
    
    if not directory.is_dir():
        print(f"Directory not found: {directory}", file=sys.stderr)
        sys.exit(2)
    
    csv_path = directory / 'ebook_rename.csv'
    
    if not csv_path.is_file():
        print(f"CSV file not found: {csv_path}", file=sys.stderr)
        sys.exit(3)
    
    with open(csv_path, 'r', encoding='utf-8', newline='') as fh:
        reader = csv.reader(fh)
        header = next(reader)
        
        if header[:2] != ['编号', '文件名']:
            print("CSV header format incorrect. Expected: 编号, 文件名", file=sys.stderr)
            sys.exit(4)
        
        rows = list(reader)
    
    file_index = build_file_index(directory)
    
    successes = []
    failures = []
    skipped = []
    
    seen_targets = set()
    
    for row in rows:
        if len(row) < 2:
            continue
        
        number_str = row[0].strip()
        new_name = row[1].strip()
        
        if not number_str:
            continue
        
        if not number_str.isdigit():
            failures.append(f"编号 {number_str} -> {new_name} (编号格式不正确)")
            continue
        
        number = int(number_str)
        
        if not new_name:
            skipped.append(f"编号 {number} (文件名为空)")
            continue
        
        original_file = file_index.get(number)
        
        if original_file is None:
            failures.append(f"编号 {number} -> {new_name} (未找到对应的原始文件)")
            continue
        
        original_path = original_file
        new_path = directory / new_name
        
        if new_path.exists() and new_path != original_path:
            if new_name in seen_targets:
                failures.append(f"{original_path.name} -> {new_name} (目标文件名重复)")
            else:
                failures.append(f"{original_path.name} -> {new_name} (目标文件已存在)")
            continue
        
        if new_path == original_path:
            skipped.append(f"{original_path.name} (文件名相同，无需重命名)")
            continue
        
        seen_targets.add(new_name)
        
        if dry_run:
            print(f"DRY-RUN: {original_path.name} -> {new_name}")
            successes.append(f"{original_path.name} -> {new_name}")
        else:
            temp_name = directory / f".rename_tmp_{number_str}_{original_path.suffix}"
            try:
                original_path.rename(temp_name)
                temp_name.rename(new_path)
                print(f"RENAMED: {original_path.name} -> {new_name}")
                successes.append(f"{original_path.name} -> {new_name}")
            except Exception as e:
                if temp_name.exists():
                    temp_name.rename(original_path)
                failures.append(f"{original_path.name} -> {new_name} (错误: {str(e)})")
    
    print(f"\nSummary:")
    print(f"Succeeded: {len(successes)}")
    for s in successes:
        print(f"  - {s}")
    
    if skipped:
        print(f"\nSkipped: {len(skipped)}")
        for s in skipped:
            print(f"  - {s}")
    
    if failures:
        print(f"\nFailed: {len(failures)}")
        for f in failures:
            print(f"  - {f}")
    
    if failures and not dry_run:
        sys.exit(1)

if __name__ == '__main__':
    main()