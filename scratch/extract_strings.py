import re

binary_path = "/Applications/Antigravity.app/Contents/Resources/bin/language_server"

print("Reading binary...")
with open(binary_path, "rb") as f:
    data = f.read()

print("Extracting strings...")
# 寻找可打印的 ASCII 字符串，长度在 4 到 200 之间
ascii_re = re.compile(b"[ -~]{4,200}")
strings = []
for m in ascii_re.finditer(data):
    try:
        s = m.group(0).decode("ascii")
        strings.append(s)
    except:
        pass

print(f"Total ASCII strings found: {len(strings)}")

# 过滤出包含 feedback、submit 等关键词的字符串
keywords = ["feedback", "submit", "report", "bug", "screenshot", "email", "log"]
matched = []
seen = set()
for s in strings:
    s_lower = s.lower()
    if any(k in s_lower for k in keywords):
        # 净化字符串，去重
        clean_s = s.strip()
        if len(clean_s) > 3 and clean_s not in seen:
            seen.add(clean_s)
            matched.append(clean_s)

print(f"Matched strings count: {len(matched)}")

# 写入文件
output_path = "/Users/ysl/projects/antigravity2-cn/scratch/feedback_strings.txt"
with open(output_path, "w", encoding="utf-8") as f:
    for m in sorted(matched, key=len):
        f.write(m + "\n")

print(f"Output saved to {output_path}")
