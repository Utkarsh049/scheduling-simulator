# ⚙️ CPU Scheduling Simulator

An interactive **web-based CPU scheduling visualizer** that demonstrates how different scheduling algorithms work — including:

- **FCFS (First Come First Serve)**
- **SJF (Shortest Job First)**
- **Priority Scheduling**
- **Round Robin**
- **Multilevel Queue Scheduling**

It offers a live visualization of process states, a dynamic **Gantt chart**, and detailed **performance statistics**, all in one simple webpage — built with **vanilla HTML, CSS, and modern JavaScript (ES Modules)**.  
No external libraries or setup required.

---

## 🚀 Quick Start

### 1. Setup Instructions

This simulator runs **entirely in your browser** — no web server or installation needed.

1. **Download** the following files and place them in the same folder:
   - `index.html`
   - `style.css`
   - `script.js`

2. **Run the Application:**  
   Double-click the `index.html` file.  
   It will open directly in your default web browser.

---

## 🖥️ User Interface Overview

The interface is divided into two main sections:

- **Left Panel:** Controls & Input Settings  
- **Right Panel:** Visualization & Simulation Logs  

### 1. Algorithm Selection

- **Single Level:** Choose from FCFS, SJF, Priority, or Round Robin.  
- **Multilevel Queue:** Simulate a 2-level queue system:
  - Queue 1 → Round Robin  
  - Queue 2 → FCFS

---

### 2. Input Panels

#### 🧩 Single Level Configuration
- **Processes:** Set the number of processes (e.g., 5).  
- **Algorithm:** Choose the scheduling algorithm.  
- **Time Quantum:** Appears if "Round Robin" is selected.  
- **Load Preset Data:** Fills example data automatically.  
- **Process List:** Input grid for:
  - Arrival Time (AT)
  - Burst Time (BT)
  - Priority (if applicable)

#### ⚙️ Multilevel Queue Configuration
- **Processes:** Set total number of processes.  
- **Time Quantum (Queue 1):** Time slice for RR queue.  
- **Load Preset Data:** Auto-fills example data.  
- **Process List:** Input grid for:
  - Arrival Time (AT)
  - Burst Time (BT)
  - Queue No. (1 or 2)

---

### 3. Simulation Controls

| Control | Description |
|----------|-------------|
| **Load & Run Simulation** | Validate inputs and start simulation |
| **Reset** | Clears simulation results |
| **Step Backward / Forward** | Move one time unit at a time |
| **Play / Pause** | Start or pause the animation |
| **Speed Slider** | Adjust playback speed |
| **Timeline Slider** | Jump to a specific time instant |

---

## 🎨 Visualization Features

### 🧠 Live Process Visualization
At each time unit, the simulator shows:

- **Waiting (Not Arrived):** Processes yet to reach Arrival Time  
- **Ready Queue:** Processes waiting for CPU  
  - (Split into Queue 1 & Queue 2 in Multilevel Mode)
- **CPU:** Currently executing process  
- **Terminated:** Completed processes  

### 🕓 Gantt Chart
Displays CPU activity over time — which process executed when.  
- **Red Marker:** Indicates current simulation time  
- **Drag Timeline Slider:** Jump through time visually  

### 🎨 Color Coding
| State | Color |
|--------|-------|
| **Processes (P0, P1, ...)** | Unique consistent colors (blue, green, amber, etc.) |
| **Idle Time** | Neutral gray (`#94a3b8`) |

---

## 🌐 Browser Compatibility

This app uses **modern ES6+ features** and supports the following browsers:

| Browser | Minimum Version |
|----------|-----------------|
| Google Chrome | 80+ |
| Mozilla Firefox | 78+ |
| Microsoft Edge | 80+ |
| Apple Safari | 14+ |

---

## 🧾 License & Contribution

This project is **open for educational use**.  
Feel free to fork, modify, and share it for learning or teaching purposes.

Contributions (bug fixes, UI improvements, new algorithms) are always welcome!

---

## 🧑‍💻 Author
**Developed by:** *UTKARSH* *23BCT0148*  
🎓 Educational tool for understanding CPU scheduling algorithms visually.

---

