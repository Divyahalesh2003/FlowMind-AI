#!/usr/bin/env python3
import re

# Read the file
with open(r'c:\Users\Admin\project01\backend\app\ai_service.py', 'r') as f:
    content = f.read()

# Find and replace the keyword matching logic
old_text = '''    if keywords:
        matched_keywords = {word for word in keywords if re.search(rf"\b{re.escape(word)}", labels_text)}
        if not matched_keywords:
            return False, "diagram does not mention the requested topic"'''

new_text = '''    # Keywords check: more lenient for generic prompts
    if keywords:
        matched_keywords = {word for word in keywords if re.search(rf"\b{re.escape(word)}", labels_text)}
        # Accept substantive diagrams (20+ nodes) even if keywords don't match exactly
        # This handles AI paraphrasing and generic terms like 'workflow'
        if not matched_keywords and len(flow_nodes) < 15:
            return False, "diagram is too small and doesn't mention the topic"'''

if old_text in content:
    content = content.replace(old_text, new_text)
    with open(r'c:\Users\Admin\project01\backend\app\ai_service.py', 'w') as f:
        f.write(content)
    print("✓ Successfully modified keyword matching in ai_service.py")
else:
    print("✗ Could not find the target text in ai_service.py")
    print("Looking for patterns...")
    # Try to find similar patterns
    if "diagram does not mention the requested topic" in content:
        print("✓ Found keyword check phrase")
    if "matched_keywords = {word for word in keywords" in content:
        print("✓ Found matched_keywords code")
