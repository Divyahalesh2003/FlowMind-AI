import requests
import json
import time

BASE_URL = "http://localhost:5000/api"

def test_diagram_generation():
    """Test generating a diagram with different layout formats"""
    
    test_prompts = [
        ("Simple workflow", None),
        ("Project management phases", "vertical"),
        ("Marketing funnel", "horizontal"),
        ("System architecture", "serpentine"),
        ("E-commerce checkout process", None),
    ]
    
    for prompt, layout_hint in test_prompts:
        print(f"\n{'='*60}")
        print(f"Testing: '{prompt}'")
        if layout_hint:
            print(f"Layout Hint: {layout_hint}")
        print('='*60)
        
        payload = {
            "prompt": prompt,
        }
        if layout_hint:
            payload["layout_hint"] = layout_hint
        
        try:
            response = requests.post(
                f"{BASE_URL}/execute",
                json=payload,
                timeout=30
            )
            
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                nodes_count = len(data.get("nodes", []))
                edges_count = len(data.get("edges", []))
                print(f"✓ Success: {nodes_count} nodes, {edges_count} edges")
                if nodes_count < 5:
                    print(f"⚠️ Warning: Very few nodes generated")
                    print(f"Response: {json.dumps(data, indent=2)[:500]}")
            else:
                print(f"✗ Failed")
                print(f"Response: {response.text[:500]}")
                try:
                    error_data = response.json()
                    print(f"Error Details: {json.dumps(error_data, indent=2)[:500]}")
                except:
                    pass
                    
        except Exception as e:
            print(f"✗ Exception: {str(e)}")

if __name__ == "__main__":
    test_diagram_generation()
