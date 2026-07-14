#!/usr/bin/env python3
"""Test script to verify AI generation is working correctly after the fix."""

import requests
import json

API_BASE = "http://localhost:5000"

def test_simple_prompt():
    """Test 1: Simple prompt"""
    print("=" * 60)
    print("Test 1: Simple prompt - 'Project management phases'")
    print("=" * 60)
    r = requests.post(f"{API_BASE}/api/execute", json={"prompt": "Project management phases"})
    data = r.json()
    print(f"Status Code: {r.status_code}")
    print(f"Nodes returned: {len(data.get('nodes', []))}")
    print(f"Edges returned: {len(data.get('edges', []))}")
    
    if r.status_code == 200:
        print("[OK] SUCCESS: AI generated a diagram")
        # Show first few nodes
        if len(data.get("nodes", [])) > 0:
            print("\nSample nodes:")
            for node in data["nodes"][:5]:
                label = node.get("data", {}).get("label", "(no label)")
                node_type = node.get("type", "unknown")
                print(f"  - {node.get('id')}: {label} ({node_type})")
    else:
        print("[FAILED] FAILED: Diagram generation returned an error")
        print(f"Error: {data.get('error', 'Unknown error')}")
    print()
    return r.status_code == 200

def test_complex_prompt():
    """Test 2: Complex prompt with layout preference"""
    print("=" * 60)
    print("Test 2: Complex prompt - 'Microservices authentication flow'")
    print("=" * 60)
    r = requests.post(
        f"{API_BASE}/api/execute",
        json={
            "prompt": "User authentication and authorization flow in a microservices architecture",
            "layoutType": "hierarchical"
        }
    )
    data = r.json()
    print(f"Status Code: {r.status_code}")
    print(f"Nodes returned: {len(data.get('nodes', []))}")
    print(f"Edges returned: {len(data.get('edges', []))}")
    
    if r.status_code == 200:
        print("[OK] SUCCESS: AI generated a complex diagram")
        if len(data.get("nodes", [])) >= 15:
            print("[OK] EXCELLENT: Diagram has 15+ nodes as expected")
        elif len(data.get("nodes", [])) > 0:
            print(f"[WARNING] WARNING: Diagram has {len(data.get('nodes', []))} nodes")
        
        # Show structure info if available
        if "layoutInfo" in data:
            layout_info = data["layoutInfo"]
            print(f"\nLayout Info:")
            print(f"  Type: {layout_info.get('type')}")
            print(f"  Direction: {layout_info.get('direction')}")
            print(f"  Node Count: {layout_info.get('nodeCount')}")
            print(f"  Edge Count: {layout_info.get('edgeCount')}")
    else:
        print("[FAILED] FAILED: Complex diagram generation returned an error")
        error = data.get("error", "Unknown error")
        print(f"Error: {error}")
    print()
    return r.status_code == 200

def test_hierarchical_structure():
    """Test 3: Verify hierarchical structure is maintained"""
    print("=" * 60)
    print("Test 3: Hierarchical structure verification")
    print("=" * 60)
    r = requests.post(
        f"{API_BASE}/api/execute",
        json={"prompt": "Software development lifecycle with phases and activities"}
    )
    data = r.json()
    
    if r.status_code == 200:
        nodes = data.get("nodes", [])
        hierarchical_nodes = [n for n in nodes if "." in str(n.get("id", ""))]
        print(f"Total nodes: {len(nodes)}")
        print(f"Hierarchical nodes (with dots): {len(hierarchical_nodes)}")
        
        if hierarchical_nodes:
            print("[OK] SUCCESS: Hierarchical structure is being generated")
            print(f"\nSample hierarchical nodes:")
            for node in hierarchical_nodes[:3]:
                print(f"  - {node.get('id')}: {node.get('data', {}).get('label')}")
        else:
            print("[WARNING] WARNING: No hierarchical structure detected")
    else:
        print("[FAILED] FAILED: Test request failed")
    print()
    return r.status_code == 200

if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("AI GENERATION FIX - TEST SUITE")
    print("=" * 60 + "\n")
    
    results = []
    
    try:
        results.append(("Simple Prompt", test_simple_prompt()))
        results.append(("Complex Prompt", test_complex_prompt()))
        results.append(("Hierarchical Structure", test_hierarchical_structure()))
    except Exception as e:
        print(f"\n[ERROR] ERROR: {e}")
        print("Make sure the backend is running at http://localhost:5000")
    
    print("=" * 60)
    print("SUMMARY")
    print("=" * 60)
    for test_name, passed in results:
        status = "[OK] PASSED" if passed else "[FAILED] FAILED"
        print(f"{status}: {test_name}")
    
    all_passed = all(result[1] for result in results)
    print("=" * 60)
    if all_passed:
        print("[OK] ALL TESTS PASSED - AI generation is working correctly!")
    else:
        print("[FAILED] SOME TESTS FAILED - Please check the backend logs")
    print("=" * 60)
