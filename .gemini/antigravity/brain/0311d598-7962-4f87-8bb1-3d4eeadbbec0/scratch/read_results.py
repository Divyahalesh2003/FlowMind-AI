import sys

if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except AttributeError:
        pass

def print_file_safe(path, encoding):
    try:
        with open(path, "r", encoding=encoding, errors="ignore") as f:
            content = f.read()
            # print only safe characters
            print(content[:1000].encode('ascii', 'replace').decode('ascii'))
    except Exception as e:
        print(f"Error reading {path}: {e}")

print("=== test_results.txt ===")
print_file_safe("c:/Users/Admin/project01/test_results.txt", "utf-16")

print("=== test_results2.txt ===")
print_file_safe("c:/Users/Admin/project01/test_results2.txt", "utf-16")
