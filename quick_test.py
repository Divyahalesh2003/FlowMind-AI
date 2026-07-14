#!/usr/bin/env python3
"""Quick test to check current AI generation status"""

import requests
import json

def test_api():
    url = "http://localhost:5000/api/execute"
    prompts = [
        "Project management phases",
        "Simple workflow",
        "E-commerce checkout process"
    ]
    
    for prompt in prompts:
        print(f"\nTesting: {prompt}")
        print("-" * 50)
        
        r = requests.post(url, json={"prompt": prompt}, timeout=60)
        print(f"Status: {r.status_code}")
        
        data = r.json()
        
        if r.status_code == 200:
            nodes = data.get("nodes", [])
            edges = data.get("edges", [])
            print(f"SUCCESS: {len(nodes)} nodes, {len(edges)} edges")
            
            # Show node distribution
            title_nodes = [n for n in nodes if n.get("data", {}).get("isTitle")]
            hier_nodes = [n for n in nodes if "." in str(n.get("id", ""))]
            print(f"  Title nodes: {len(title_nodes)}")
            print(f"  Hierarchical nodes: {len(hier_nodes)}")
        else:
            error = data.get("error", "Unknown error")
            print(f"FAILED: {error[:200]}")

if __name__ == "__main__":
    test_api()
