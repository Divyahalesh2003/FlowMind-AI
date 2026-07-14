import requests
import json

BASE_URL = "http://localhost:5000/api"

long_prompt = """
# Smart Manufacturing & Code Generation Platform
## Application Overview
Cloud-hosted web application for:
* Configuration-based code generation
* Manufacturing analytics
* AI-driven process optimization
* CNC/CMM/PLC monitoring
* Statistical and anomaly analysis
Modern industrial dashboard style UI with responsive design.
---
# User Roles
## Admin
* Manage users
* Configure system settings
* Manage templates and rules
* View analytics dashboards
## Engineer
* Configure code generation parameters
* Generate and download code
* Monitor machine/process analytics
## Operator
* Monitor machine dashboards
* View alerts and recommendations
---
# Main Modules
1. Login & Authentication
2. Dashboard
3. Configuration Management
4. Code Generation
5. Machine Monitoring
6. Analytics Dashboard
7. AI Recommendations
8. Alerts & Notifications
9. Reports & Export
10. User Management
11. Settings
---
# Required Screens
## Login Screen
* Modern industrial login page
* Company logo
* Username/password
* Remember me
* Forgot password
---
## Main Dashboard
Show:
* KPI cards
* Machine status
* Active alerts
* Energy usage charts
* Process health indicators
* AI recommendations
Recent activities
Widgets:
* Total Machines
* Quality Score
* Energy Usage
* Active Alerts
* Process Efficiency
---
## Configuration Management Features:
* Add/Edit/Delete configurations
* Dynamic parameter forms
* Validation rules
* Template selection
* Search and filters
* Version management
---
## Code Generation Screen Features:
* Select template/project
* Input parameters
* Generate code
* Code preview with syntax highlighting
* Download/export generated code
Layout:
* Left panel -> Inputs
* Right panel -> Generated code preview
---
## Machine Monitoring Dashboard Features:
* Real-time machine status
* CNC/CMM/PLC monitoring
* Live logs
"""

try:
    print("Sending request to backend...")
    r = requests.post(
        f"{BASE_URL}/execute",
        json={"prompt": long_prompt},
        timeout=60
    )
    print("Status Code:", r.status_code)
    data = r.json()
    if r.status_code == 200:
        nodes = data.get("nodes", [])
        edges = data.get("edges", [])
        print(f"SUCCESS: Generated {len(nodes)} nodes and {len(edges)} edges!")
        if len(nodes) > 0:
            print("First 3 nodes:")
            for n in nodes[:3]:
                print(f"  - {n.get('id')}: {n.get('data', {}).get('label')}")
            print("Last 3 nodes:")
            for n in nodes[-3:]:
                print(f"  - {n.get('id')}: {n.get('data', {}).get('label')}")
    else:
        print("FAILED:", data.get("error", "Unknown error"))
except Exception as e:
    print("Error:", e)
