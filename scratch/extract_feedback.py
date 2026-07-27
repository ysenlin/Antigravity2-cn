import re
import json
import os

# 读取 main.js 内容
main_js_path = "/Users/ysl/projects/antigravity2-cn/_temp_main.js"
print("Reading main.js...")
with open(main_js_path, "r", encoding="utf-8") as f:
    content = f.read()

# 找出所有的字符串。因为是压缩后的 JS，我们用正则匹配常用的引号字符串。
# 这里匹配常见的双引号、单引号包裹的、包含英文字母且长度在 3 到 150 之间的字符串
str_re = re.compile(r'(?:"([^"\\]*(?:\\.[^"\\]*)*)"|\'([^\'\\]*(?:\\.[^\'\\]*)*)\')')

all_strings = set()
for m in str_re.finditer(content):
    s = m.group(1) or m.group(2)
    if s:
        # 去掉转义字符
        s = s.replace('\\"', '"').replace("\\'", "'").replace("\\n", "\n").replace("\\t", "\t")
        all_strings.add(s)

print(f"Total extracted strings: {len(all_strings)}")

# 加载现有的词典
dicts_dir = "/Users/ysl/projects/antigravity2-cn/dicts"
existing_keys = set()
for f_name in os.listdir(dicts_dir):
    if f_name.endswith(".json"):
        with open(os.path.join(dicts_dir, f_name), "r", encoding="utf-8") as df:
            try:
                data = json.load(df)
                for k in data.keys():
                    existing_keys.add(k.strip().lower())
            except:
                pass

print(f"Total existing dictionary keys: {len(existing_keys)}")

# 过滤出包含 feedback、submit 等关键词，且尚未被翻译的字符串
keywords = ["feedback", "submit", "bug", "screenshot", "attach", "log", "email", "report", "feature"]
untranslated_feedback = []
untranslated_general = []

for s in all_strings:
    s_clean = s.strip()
    if not s_clean or len(s_clean) < 3:
        continue
    
    # 检查是否包含英文字母
    if not re.search(r'[a-zA-Z]', s_clean):
        continue
        
    s_lower = s_clean.lower()
    
    # 检查是否已经是字典中的键
    if s_lower in existing_keys:
        continue
        
    # 过滤掉一些明显的代码/变量/路径/URL/CSS/类名
    if re.search(r'^[a-zA-Z0-9_\-\.]+$', s_clean) and len(s_clean) > 15:
        # 排除长的变量名，但排除有空格的
        if ' ' not in s_clean:
            continue
            
    if s_clean.startswith("/") or s_clean.startswith("http") or s_clean.startswith("data:"):
        continue
        
    if "{" in s_clean or "}" in s_clean or "(" in s_clean or ")" in s_clean or ";" in s_clean:
        # 排除包含代码逻辑的字符串，比如 js 片段
        continue

    # 包含关键词的作为 feedback 候选
    if any(k in s_lower for k in keywords):
        untranslated_feedback.append(s_clean)
    else:
        # 其他的非代码普通短句，也作为候选 UI 文本
        if ' ' in s_clean and len(s_clean) > 8:
            untranslated_general.append(s_clean)

print(f"Untranslated feedback strings: {len(untranslated_feedback)}")
print(f"Untranslated general strings: {len(untranslated_general)}")

# 写入输出文件
output_path = "/Users/ysl/projects/antigravity2-cn/scratch/untranslated.json"
result = {
    "feedback_related": sorted(list(set(untranslated_feedback))),
    "general_ui_related": sorted(list(set(untranslated_general)))
}

with open(output_path, "w", encoding="utf-8") as out_f:
    json.dump(result, out_f, indent=4, ensure_ascii=False)

print(f"Results saved to {output_path}")
