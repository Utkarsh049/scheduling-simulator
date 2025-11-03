
const PROCESS_COLORS = [
    '#3b82f6', // blue-500
    '#10b981', // green-500
    '#f59e0b', // amber-500
    '#8b5cf6', // violet-500
    '#ec4899', // pink-500
    '#6366f1', // indigo-500
    '#06b6d4', // cyan-500
    '#f43f5e', // rose-500
    '#d946ef', // fuchsia-500
    '#14b8a6', // teal-500
];
const IDLE_COLOR = '#94a3b8'; // slate-400

// --- GLOBAL STATE ---
let appState = {
    currentScheduler: 'single', // 'single' or 'multi'
    currentAlgorithm: 'fcfs',   // 'fcfs', 'sjf_np', 'sjf_p', etc.
    animationTrace: [],
    currentStep: 0,
    isPlaying: false,
    animationSpeed: 1.0,
    animationInterval: null,
    simulationData: null,
    finalStats: null,
    totalTime: 0,
};

// --- 1. UI CONTROLLER ---
class UIController {
    constructor() {
        this.app = null; 
        
        // --- Modals ---
        this.errorModal = document.getElementById('error-modal');
        this.errorModalTitle = document.getElementById('error-modal-title');
        this.errorModalMessage = document.getElementById('error-modal-message');
        this.errorModalClose = document.getElementById('error-modal-close');

        // --- Algorithm Tabs ---
        this.tabSingle = document.getElementById('tab-single');
        this.tabMulti = document.getElementById('tab-multi');
        this.panelSingle = document.getElementById('panel-single');
        this.panelMulti = document.getElementById('panel-multi');

        // --- Inputs ---
        this.single = {
            p: document.getElementById('single-processes'),
            algorithm: document.getElementById('single-algorithm'),
            quantumContainer: document.getElementById('rr-quantum-container'),
            quantum: document.getElementById('rr-quantum'),
            preset: document.getElementById('single-load-preset'),
            grid: document.getElementById('single-process-grid'),
        };
        this.multi = {
            p: document.getElementById('multi-processes'),
            quantum: document.getElementById('multi-quantum'),
            preset: document.getElementById('multi-load-preset'),
            grid: document.getElementById('multi-process-grid'),
        };

        // --- Controls ---
        this.btnLoad = document.getElementById('btn-load-data');
        this.btnReset = document.getElementById('btn-reset');
        this.btnStepBack = document.getElementById('btn-step-backward');
        this.btnPlayPause = document.getElementById('btn-play-pause');
        this.btnStepFwd = document.getElementById('btn-step-forward');
        this.iconPlay = document.getElementById('icon-play');
        this.iconPause = document.getElementById('icon-pause');
        
        // --- Sliders ---
        this.sliderSpeed = document.getElementById('slider-speed');
        this.speedLabel = document.getElementById('speed-label');
        this.sliderTimeline = document.getElementById('slider-timeline');
        this.timelineLabel = document.getElementById('timeline-label');

        // --- Outputs ---
        this.logOutput = document.getElementById('log-output');
        this.statsOutput = document.getElementById('stats-output');
        
        // --- Visualization ---
        this.waitingPool = document.getElementById('waiting-pool');
        this.singleQueueVis = document.getElementById('single-queue-vis');
        this.readyQueue = document.getElementById('ready-queue');
        this.multiQueueVis = document.getElementById('multi-queue-vis');
        this.readyQueue1 = document.getElementById('ready-queue-1');
        this.readyQueue2 = document.getElementById('ready-queue-2');
        this.cpuBox = document.getElementById('cpu-box');
        this.terminatedPool = document.getElementById('terminated-pool');
        this.ganttChart = document.getElementById('gantt-chart');
        this.timeMarker = document.getElementById('time-marker');
        this.timeMarkerLabel = document.getElementById('time-marker-label');
    }

    initListeners(app) {
        this.app = app; 
        
        // Modals
        this.errorModalClose.addEventListener('click', () => this.hideModal(this.errorModal));
        this.errorModal.addEventListener('click', (e) => {
            if (e.target === this.errorModal) this.hideModal(this.errorModal);
        });

        // Tabs
        this.tabSingle.addEventListener('click', () => this.switchTab('single'));
        this.tabMulti.addEventListener('click', () => this.switchTab('multi'));
        
        // Presets
        this.single.preset.addEventListener('click', () => this.setSinglePreset());
        this.multi.preset.addEventListener('click', () => this.setMultiPreset());

        // Input Grid Generation
        this.single.p.addEventListener('change', () => this.updateInputGrids());
        this.single.algorithm.addEventListener('change', (e) => {
            appState.currentAlgorithm = e.target.value;
            this.updateAlgorithmView();
        });
        this.multi.p.addEventListener('change', () => this.updateInputGrids());

        // Controls
        this.btnLoad.addEventListener('click', () => this.app.loadAndRun());
        this.btnReset.addEventListener('click', () => this.app.reset());
        this.btnPlayPause.addEventListener('click', () => this.app.togglePlayPause());
        this.btnStepBack.addEventListener('click', () => this.app.stepBackward());
        this.btnStepFwd.addEventListener('click', () => this.app.stepForward());

        this.sliderSpeed.addEventListener('input', (e) => this.app.setSpeed(parseFloat(e.target.value)));
        this.sliderTimeline.addEventListener('input', (e) => this.app.jumpToStep(parseInt(e.target.value)));
        
        // Initial state
        this.updateAlgorithmView();
        this.updateInputGrids();
        this.setSinglePreset();
    }

    // --- Modal Management ---
    showErrorModal(title, message) {
        this.errorModalTitle.textContent = title;
        this.errorModalMessage.textContent = message;
        this.errorModal.classList.add('visible');
    }
    
    hideModal(modal) {
        modal.classList.remove('visible');
    }
    
    // --- Tab Switching ---
    switchTab(tab) {
        appState.currentScheduler = tab;
        if (tab === 'single') {
            this.tabSingle.classList.add('active');
            this.tabMulti.classList.remove('active');
            this.panelSingle.classList.remove('hidden');
            this.panelMulti.classList.add('hidden');
            
            this.singleQueueVis.classList.remove('hidden');
            this.multiQueueVis.classList.add('hidden');
            
            appState.currentAlgorithm = this.single.algorithm.value;
        } else {
            this.tabSingle.classList.remove('active');
            this.tabMulti.classList.add('active');
            this.panelSingle.classList.add('hidden');
            this.panelMulti.classList.remove('hidden');
            
            this.singleQueueVis.classList.add('hidden');
            this.multiQueueVis.classList.remove('hidden');
            
            appState.currentAlgorithm = 'multi';
        }
        this.updateAlgorithmView(); 
        this.app.reset();
    }

    // --- Dynamic Input Grid Management ---
    updateAlgorithmView() {
        const alg = appState.currentAlgorithm;
        const isRR = alg === 'rr';
        const isPriority = alg.includes('priority');
        
        this.single.quantumContainer.classList.toggle('hidden', !isRR);
        this.updateInputGrids(); // Re-generate grids to show/hide columns
    }

    updateInputGrids() {
        if (appState.currentScheduler === 'single') {
            const p = parseInt(this.single.p.value) || 0;
            const alg = this.single.algorithm.value;
            const showPriority = alg.includes('priority');
            this.generateProcessGrid(this.single.grid, p, showPriority, false);
        } else {
            const p = parseInt(this.multi.p.value) || 0;
            this.generateProcessGrid(this.multi.grid, p, false, true);
        }
    }

    generateProcessGrid(container, rows, showPriority, showQueue) {
        container.innerHTML = ''; // Clear existing grid
        if (rows === 0) return;
        
        let columns = ["Process", "Arrival Time", "Burst Time"];
        if (showPriority) columns.push("Priority");
        if (showQueue) columns.push("Queue No.");
        
        container.style.gridTemplateColumns = `repeat(${columns.length}, 1fr)`;
        
        // Add column headers
        for (const col of columns) {
            const label = document.createElement('div');
            label.className = 'grid-label';
            label.textContent = col;
            container.appendChild(label);
        }

        // Add rows
        for (let i = 0; i < rows; i++) {
            // Process ID
            const label = document.createElement('div');
            label.className = 'grid-label';
            label.textContent = `P${i}`;
            container.appendChild(label);
            
            // AT
            const atInput = document.createElement('input');
            atInput.type = 'number';
            atInput.className = 'grid-input';
            atInput.min = '0';
            atInput.placeholder = 'AT';
            atInput.dataset.row = i;
            atInput.dataset.col = 'at';
            container.appendChild(atInput);
            
            // BT
            const btInput = document.createElement('input');
            btInput.type = 'number';
            btInput.className = 'grid-input';
            btInput.min = '1';
            btInput.placeholder = 'BT';
            btInput.dataset.row = i;
            btInput.dataset.col = 'bt';
            container.appendChild(btInput);
            
            // Priority (if needed)
            if (showPriority) {
                const prioInput = document.createElement('input');
                prioInput.type = 'number';
                prioInput.className = 'grid-input';
                prioInput.min = '0';
                prioInput.placeholder = 'Prio';
                prioInput.dataset.row = i;
                prioInput.dataset.col = 'priority';
                container.appendChild(prioInput);
            }
            
            // Queue (if needed)
            if (showQueue) {
                const qInput = document.createElement('input');
                qInput.type = 'number';
                qInput.className = 'grid-input';
                qInput.min = '1';
                qInput.max = '2';
                qInput.placeholder = '1 or 2';
                qInput.dataset.row = i;
                qInput.dataset.col = 'queue';
                container.appendChild(qInput);
            }
        }
    }
    
    // --- Input Parsing ---
    validateInputs() {
        this.clearLog();
        document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
        
        let processes = [];
        let algorithm = appState.currentAlgorithm;
        let timeQuantum = null;
        
        try {
            let numProcesses = 0;
            let gridContainer = null;
            
            if (appState.currentScheduler === 'single') {
                numProcesses = parseInt(this.single.p.value);
                gridContainer = this.single.grid;
                
                if (algorithm === 'rr') {
                    timeQuantum = parseInt(this.single.quantum.value);
                    if (isNaN(timeQuantum) || timeQuantum <= 0) {
                        throw new Error("Time Quantum must be a positive number.");
                    }
                }
            } else { // multi
                numProcesses = parseInt(this.multi.p.value);
                gridContainer = this.multi.grid;
                timeQuantum = parseInt(this.multi.quantum.value);
                if (isNaN(timeQuantum) || timeQuantum <= 0) {
                    throw new Error("Time Quantum (for Q1) must be a positive number.");
                }
            }

            if (isNaN(numProcesses) || numProcesses <= 0) {
                throw new Error("Number of processes must be greater than 0.");
            }
            
            const inputs = gridContainer.querySelectorAll('input');
            for (let i = 0; i < numProcesses; i++) {
                const atInput = gridContainer.querySelector(`input[data-row="${i}"][data-col="at"]`);
                const btInput = gridContainer.querySelector(`input[data-row="${i}"][data-col="bt"]`);
                
                const at = parseInt(atInput.value);
                const bt = parseInt(btInput.value);
                
                if (isNaN(at) || at < 0) this.markInputError(atInput, "Arrival Time must be >= 0.");
                if (isNaN(bt) || bt <= 0) this.markInputError(btInput, "Burst Time must be > 0.");
                
                let priority = 0;
                if (algorithm.includes('priority')) {
                    const prioInput = gridContainer.querySelector(`input[data-row="${i}"][data-col="priority"]`);
                    priority = parseInt(prioInput.value);
                    if (isNaN(priority) || priority < 0) this.markInputError(prioInput, "Priority must be >= 0.");
                }
                
                let queue = 1;
                if (appState.currentScheduler === 'multi') {
                    const qInput = gridContainer.querySelector(`input[data-row="${i}"][data-col="queue"]`);
                    queue = parseInt(qInput.value);
                    if (isNaN(queue) || (queue !== 1 && queue !== 2)) this.markInputError(qInput, "Queue must be 1 or 2.");
                }
                
                processes.push({
                    id: `P${i}`,
                    at: at,
                    bt: bt,
                    priority: priority,
                    queue: queue,
                    color: PROCESS_COLORS[i % PROCESS_COLORS.length],
                    // Simulation state
                    remaining_bt: bt,
                    state: 'waiting', // waiting -> ready -> running -> terminated
                    ct: 0,
                    tat: 0,
                    wt: 0,
                });
            }
            
            if (document.querySelectorAll('.input-error').length > 0) {
                throw new Error("Please fix the errors in the process list.");
            }
            
            return { processes, algorithm, timeQuantum };

        } catch (e) {
            this.showErrorModal('Input Validation Failed', e.message);
            return null;
        }
    }
    
    markInputError(inputElement, message) {
        inputElement.classList.add('input-error');
        this.log(message, 'error');
    }
    
    // --- Output Logging ---
    log(message, type = 'info') {
        const prefix = type === 'error' ? '[ERROR] ' : type === 'success' ? '[SUCCESS] ' : '[INFO] ';
        this.logOutput.value += prefix + message + '\n';
        this.logOutput.scrollTop = this.logOutput.scrollHeight;
    }

    clearLog() {
        this.logOutput.value = '';
    }

    // --- Statistics Output ---
    updateStats(stats) {
        if (!stats) {
            this.statsOutput.innerHTML = '<p class="text-slate-600">Simulation not yet run.</p>';
            return;
        }

        let tableHtml = `
            <table class="w-full text-left text-sm">
                <thead class="bg-slate-100">
                    <tr>
                        <th class="p-2">Process</th>
                        <th class="p-2">AT</th>
                        <th class="p-2">BT</th>
                        <th class="p-2">CT</th>
                        <th class="p-2">TAT</th>
                        <th class="p-2">WT</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        for(const p of stats.processes) {
            tableHtml += `
                <tr class="border-b">
                    <td class="p-2 font-medium" style="color:${p.color}">■ ${p.id}</td>
                    <td class="p-2">${p.at}</td>
                    <td class="p-2">${p.bt}</td>
                    <td class="p-2">${p.ct}</td>
                    <td class="p-2">${p.tat}</td>
                    <td class="p-2">${p.wt}</td>
                </tr>
            `;
        }
        
        tableHtml += `
                </tbody>
                <tfoot class="font-bold">
                    <tr class="bg-slate-50">
                        <td class="p-2" colspan="4">Averages</td>
                        <td class="p-2">${stats.avg_tat.toFixed(2)}</td>
                        <td class="p-2">${stats.avg_wt.toFixed(2)}</td>
                    </tr>
                </tfoot>
            </table>
        `;
        
        this.statsOutput.innerHTML = tableHtml;
    }
    
    // --- Control State ---
    setPlay(isPlaying) {
        appState.isPlaying = isPlaying;
        this.iconPlay.classList.toggle('hidden', isPlaying);
        this.iconPause.classList.toggle('hidden', !isPlaying);
        this.btnPlayPause.title = isPlaying ? 'Pause' : 'Play';
        this.btnPlayPause.classList.toggle('btn-success', !isPlaying);
        this.btnPlayPause.classList.toggle('btn-secondary', isPlaying);
    }

    updateSpeedLabel(speed) {
        this.speedLabel.textContent = `${speed.toFixed(2)}x`;
    }

    updateControls() {
        const { currentStep, animationTrace } = appState;
        const totalSteps = animationTrace.length;
        const hasTrace = totalSteps > 0;
        
        this.btnLoad.disabled = appState.isPlaying;
        this.btnPlayPause.disabled = !hasTrace;
        this.btnStepBack.disabled = !hasTrace || currentStep === 0;
        this.btnStepFwd.disabled = !hasTrace || currentStep === totalSteps - 1;
        this.sliderTimeline.disabled = !hasTrace;
        
        if (hasTrace) {
            this.sliderTimeline.max = totalSteps - 1;
            this.sliderTimeline.value = currentStep;
            this.timelineLabel.textContent = `Time ${currentStep}`;
        } else {
            this.sliderTimeline.max = 0;
            this.sliderTimeline.value = 0;
            this.timelineLabel.textContent = `Time 0`;
        }
    }
    
    // --- Visualization Update ---
    updateVisualization(step) {
        if (!step) {
            this.waitingPool.innerHTML = '';
            this.readyQueue.innerHTML = '';
            this.readyQueue1.innerHTML = '';
            this.readyQueue2.innerHTML = '';
            this.cpuBox.innerHTML = '';
            this.terminatedPool.innerHTML = '';
            this.ganttChart.innerHTML = `<div id="time-marker" class="time-marker" style="left: 0px;"><div id="time-marker-label" class="time-marker-label">0</div></div>`;
            this.timeMarker = document.getElementById('time-marker');
            this.timeMarkerLabel = document.getElementById('time-marker-label');
            return;
        }

        // Update Process State Pools
        this.waitingPool.innerHTML = '';
        this.readyQueue.innerHTML = '';
        this.readyQueue1.innerHTML = '';
        this.readyQueue2.innerHTML = '';
        this.cpuBox.innerHTML = '';
        this.terminatedPool.innerHTML = '';

        for (const p of step.processes) {
            const box = this.createProcessBox(p);
            switch(p.state) {
                case 'waiting':
                    this.waitingPool.appendChild(box);
                    break;
                case 'ready':
                    if (appState.currentScheduler === 'multi') {
                        if (p.queue === 1) this.readyQueue1.appendChild(box);
                        else this.readyQueue2.appendChild(box);
                    } else {
                        this.readyQueue.appendChild(box);
                    }
                    break;
                case 'running':
                    this.cpuBox.appendChild(box);
                    break;
                case 'terminated':
                    this.terminatedPool.appendChild(box);
                    break;
            }
        }
        
        // Update Gantt Chart
        const totalTime = appState.totalTime;
        const ganttWidth = Math.max(800, totalTime * 20); // 20px per time unit
        this.ganttChart.style.width = `${ganttWidth}px`;
        this.ganttChart.innerHTML = ''; // Clear
        
        for (const block of step.ganttChart) {
            const widthPercent = (block.duration / totalTime) * 100;
            const blockEl = document.createElement('div');
            blockEl.className = 'gantt-block';
            blockEl.style.width = `${widthPercent}%`;
            blockEl.style.backgroundColor = block.id === 'Idle' ? IDLE_COLOR : block.color;
            blockEl.textContent = block.id;
            
            const startTime = document.createElement('span');
            startTime.className = 'gantt-block-time';
            startTime.textContent = block.start;
            blockEl.appendChild(startTime);
            
            // Add end time only for the last block
            if (block === step.ganttChart[step.ganttChart.length - 1]) {
                const endTime = document.createElement('span');
                endTime.className = 'gantt-block-time-end';
                endTime.textContent = block.end;
                blockEl.appendChild(endTime);
            }
            
            this.ganttChart.appendChild(blockEl);
        }
        
        // Update Time Marker
        const markerPercent = (step.time / totalTime) * 100;
        const markerEl = document.createElement('div');
        markerEl.id = 'time-marker';
        markerEl.className = 'time-marker';
        markerEl.style.left = `${markerPercent}%`;
        
        const labelEl = document.createElement('div');
        labelEl.id = 'time-marker-label';
        labelEl.className = 'time-marker-label';
        labelEl.textContent = step.time;
        markerEl.appendChild(labelEl);
        
        this.ganttChart.appendChild(markerEl);
    }
    
    createProcessBox(p) {
        const box = document.createElement('div');
        box.className = 'process-box';
        box.style.backgroundColor = p.color;
        
        const idLabel = document.createElement('span');
        idLabel.className = 'process-box-label';
        idLabel.textContent = p.id;
        box.appendChild(idLabel);
        
        let subtext = '';
        if (p.state === 'running' || p.state === 'ready') {
            subtext = `BT: ${p.remaining_bt}`;
        } else if (p.state === 'waiting') {
            subtext = `AT: ${p.at}`;
        } else {
            subtext = `CT: ${p.ct}`;
        }
        
        const subLabel = document.createElement('span');
        subLabel.className = 'process-box-sub';
        subLabel.textContent = subtext;
        box.appendChild(subLabel);
        
        return box;
    }

    // --- Presets ---
    setSinglePreset() {
        this.single.p.value = 5;
        this.single.algorithm.value = 'rr'; // Default to RR
        this.single.quantum.value = 2;
        this.updateAlgorithmView(); // This regenerates the grid
        
        const processes = [
            { at: 0, bt: 5, priority: 2 }, // P0
            { at: 1, bt: 3, priority: 1 }, // P1
            { at: 2, bt: 1, priority: 3 }, // P2
            { at: 3, bt: 2, priority: 5 }, // P3
            { at: 4, bt: 3, priority: 4 }, // P4
        ];
        
        this.fillProcessGrid(this.single.grid, processes);
    }
    
    setMultiPreset() {
        this.multi.p.value = 6;
        this.multi.quantum.value = 2;
        this.updateInputGrids(); // Regenerates grid
        
        const processes = [
            { at: 0, bt: 4, queue: 1 }, // P0
            { at: 1, bt: 3, queue: 1 }, // P1
            { at: 2, bt: 5, queue: 2 }, // P2
            { at: 3, bt: 2, queue: 1 }, // P3
            { at: 4, bt: 4, queue: 2 }, // P4
            { at: 5, bt: 3, queue: 2 }, // P5
        ];
        
        this.fillProcessGrid(this.multi.grid, processes);
    }
    
    fillProcessGrid(container, processes) {
        for (let i = 0; i < processes.length; i++) {
            const p = processes[i];
            container.querySelector(`input[data-row="${i}"][data-col="at"]`).value = p.at;
            container.querySelector(`input[data-row="${i}"][data-col="bt"]`).value = p.bt;
            
            const prioInput = container.querySelector(`input[data-row="${i}"][data-col="priority"]`);
            if (prioInput) prioInput.value = p.priority;
            
            const qInput = container.querySelector(`input[data-row="${i}"][data-col="queue"]`);
            if (qInput) qInput.value = p.queue;
        }
    }
}

// --- 2. ALGORITHM ENGINE ---
class AlgorithmEngine {
    
    runSimulation(processes, algorithm, timeQuantum) {
        // Deep copy processes to avoid modifying the original input data
        let simProcesses = JSON.parse(JSON.stringify(processes));
        let n = simProcesses.length;
        let trace = [];
        let ganttChart = [];
        
        let time = 0;
        let completed = 0;
        let runningProcess = null;
        let readyQueue = [];
        let readyQueue2 = []; // For multilevel
        let currentQuantum = 0;
        let lastGanttBlock = null;

        const addGanttBlock = (id, color, start, end) => {
            const duration = end - start;
            if (duration === 0) return;
            
            if (lastGanttBlock && lastGanttBlock.id === id) {
                // Extend previous block
                lastGanttBlock.end = end;
                lastGanttBlock.duration = end - lastGanttBlock.start;
            } else {
                // Create new block
                lastGanttBlock = { id, color, start, end, duration };
                ganttChart.push(lastGanttBlock);
            }
        };

        const addTraceStep = () => {
            // Sort ready queues for visualization
            const sortFunc = this.getSortFunction(algorithm, false); // Get non-preemptive sort
            readyQueue.sort(sortFunc);
            
            trace.push({
                time: time,
                processes: JSON.parse(JSON.stringify(simProcesses)),
                readyQueue: [...readyQueue],
                readyQueue2: [...readyQueue2],
                runningProcess: runningProcess ? runningProcess.id : null,
                ganttChart: JSON.parse(JSON.stringify(ganttChart)),
            });
        };
        
        // Add initial state at t=0
        addTraceStep();

        while (completed < n) {
            // 1. Add arriving processes to the ready queue
            for (const p of simProcesses) {
                if (p.state === 'waiting' && p.at === time) {
                    p.state = 'ready';
                    if (algorithm === 'multi') {
                        if (p.queue === 1) readyQueue.push(p);
                        else readyQueue2.push(p);
                    } else {
                        readyQueue.push(p);
                    }
                }
            }
            
            // 2. Handle the running process
            if (runningProcess) {
                runningProcess.remaining_bt--;
                currentQuantum++;
                
                let isCompleted = runningProcess.remaining_bt === 0;
                let isPreempted = false;
                
                if (isCompleted) {
                    runningProcess.state = 'terminated';
                    runningProcess.ct = time + 1;
                    runningProcess.tat = runningProcess.ct - runningProcess.at;
                    runningProcess.wt = runningProcess.tat - runningProcess.bt;
                    addGanttBlock(runningProcess.id, runningProcess.color, time, time + 1);
                    
                    runningProcess = null;
                    completed++;
                    currentQuantum = 0;
                } else {
                    // Check for preemption
                    if (algorithm === 'rr' && currentQuantum === timeQuantum) {
                        isPreempted = true;
                    } else if (algorithm === 'sjf_p') {
                        const bestInQueue = this.findNextProcess(readyQueue, 'sjf_p');
                        if (bestInQueue && bestInQueue.remaining_bt < runningProcess.remaining_bt) {
                            isPreempted = true;
                        }
                    } else if (algorithm === 'priority_p') {
                        const bestInQueue = this.findNextProcess(readyQueue, 'priority_p');
                        if (bestInQueue && bestInQueue.priority < runningProcess.priority) {
                            isPreempted = true;
                        }
                    } else if (algorithm === 'multi' && runningProcess.queue === 1 && currentQuantum === timeQuantum) {
                        // RR preemption for Q1
                        isPreempted = true;
                    }
                    
                    if (algorithm === 'multi' && runningProcess.queue === 2 && readyQueue.length > 0) {
                        // Q1 process arrived, preempt Q2
                        isPreempted = true;
                    }

                    if (isPreempted) {
                        runningProcess.state = 'ready';
                        if (algorithm === 'multi') {
                            if(runningProcess.queue === 1) readyQueue.push(runningProcess);
                            else readyQueue2.push(runningProcess);
                        } else {
                            readyQueue.push(runningProcess);
                        }
                        addGanttBlock(runningProcess.id, runningProcess.color, time, time + 1);
                        runningProcess = null;
                        currentQuantum = 0;
                    }
                }
            }
            
            // 3. Select a new process if CPU is free
            if (runningProcess === null) {
                let nextProcess = null;
                
                if (algorithm === 'multi') {
                    if (readyQueue.length > 0) {
                        nextProcess = this.findNextProcess(readyQueue, 'rr'); // Q1 is RR
                        if (nextProcess) readyQueue.splice(readyQueue.indexOf(nextProcess), 1);
                    } else if (readyQueue2.length > 0) {
                        nextProcess = this.findNextProcess(readyQueue2, 'fcfs'); // Q2 is FCFS
                        if (nextProcess) readyQueue2.splice(readyQueue2.indexOf(nextProcess), 1);
                    }
                } else {
                    nextProcess = this.findNextProcess(readyQueue, algorithm);
                    if (nextProcess) readyQueue.splice(readyQueue.indexOf(nextProcess), 1);
                }

                if (nextProcess) {
                    runningProcess = nextProcess;
                    runningProcess.state = 'running';
                    currentQuantum = 0;
                }
            }
            
            // 4. Update Gantt chart for the current time slice
            if (runningProcess && runningProcess.state !== 'terminated') {
                addGanttBlock(runningProcess.id, runningProcess.color, time, time + 1);
            } else if (!runningProcess && completed < n) {
                addGanttBlock('Idle', IDLE_COLOR, time, time + 1);
            }
            
            time++;
            addTraceStep();
            
            // Safety break
            if (time > 1000) {
                // Cannot call app.ui directly, so we'll just break
                // This would be better handled by passing the UI controller
                // or using a callback, but for this structure, we'll just break.
                console.error("Simulation exceeded 1000 time units.");
                break;
            }
        }
        
        // Calculate final stats
        let total_tat = 0;
        let total_wt = 0;
        for (const p of simProcesses) {
            total_tat += p.tat;
            total_wt += p.wt;
        }
        const finalStats = {
            processes: simProcesses,
            avg_tat: total_tat / n,
            avg_wt: total_wt / n,
        };

        return { trace, finalStats, totalTime: time };
    }
    
    findNextProcess(queue, algorithm) {
        if (queue.length === 0) return null;
        
        const sortFunc = this.getSortFunction(algorithm);

        const sortedQueue = [...queue].sort(sortFunc);
        return sortedQueue[0];
    }
    
    getSortFunction(algorithm, isPreemptive = true) {
        switch(algorithm) {
            case 'fcfs':
            case 'rr':
                return (a, b) => a.at - b.at;
            case 'sjf_np':
                return (a, b) => {
                    if (a.bt !== b.bt) return a.bt - b.bt;
                    return a.at - b.at;
                };
            case 'sjf_p':
                return (a, b) => {
                    if (a.remaining_bt !== b.remaining_bt) return a.remaining_bt - b.remaining_bt;
                    return a.at - b.at;
                };
            case 'priority_np':
            case 'priority_p':
                return (a, b) => {
                    if (a.priority !== b.priority) return a.priority - b.priority;
                    return a.at - b.at;
                };
            default:
                return (a, b) => a.at - b.at;
        }
    }
}

// --- 3. APPLICATION MANAGER ---
class AppManager {
    constructor() {
        this.ui = new UIController();
        this.engine = new AlgorithmEngine();
        this.ui.initListeners(this);
        this.reset();
    }
    
    loadAndRun() {
        this.stopAnimation();
        
        // 1. Validate inputs
        const data = this.ui.validateInputs();
        if (!data) {
            return; 
        }
        
        this.ui.log('Input validation successful. Running simulation...');
        appState.simulationData = data;
        
        // 2. Run simulation
        const { trace, finalStats, totalTime } = this.engine.runSimulation(
            data.processes, 
            data.algorithm, 
            data.timeQuantum
        );
        
        // 3. Update UI with results
        if (trace) {
            // Safety break check
            if (totalTime > 1000) {
                 this.ui.showErrorModal("Simulation Error", "Simulation exceeded 1000 time units. Check for infinite loops.");
            }
            appState.animationTrace = trace;
            appState.finalStats = finalStats;
            appState.totalTime = totalTime;
            appState.currentStep = 0;
            this.ui.log(`Simulation complete. Total time: ${totalTime}. ${trace.length} steps generated.`);
            this.ui.log('--- FINAL RESULT ---', 'success');
            this.ui.updateStats(finalStats);
            this.updateUI();
        } else {
            this.ui.log('Failed to run simulation.', 'error');
            this.reset();
        }
    }

    reset() {
        this.stopAnimation();
        appState.animationTrace = [];
        appState.currentStep = 0;
        appState.simulationData = null;
        appState.finalStats = null;
        appState.totalTime = 0;
        this.ui.clearLog();
        this.ui.log('Simulator reset. Ready to load data.');
        this.ui.updateStats(null);
        this.updateUI();
    }

    // --- Animation Control ---
    stepForward() {
        this.stopAnimation();
        const { currentStep, animationTrace } = appState;
        if (currentStep < animationTrace.length - 1) {
            appState.currentStep++;
            this.updateUI();
        }
    }

    stepBackward() {
        this.stopAnimation();
        const { currentStep } = appState;
        if (currentStep > 0) {
            appState.currentStep--;
            this.updateUI();
        }
    }

    jumpToStep(step) {
        this.stopAnimation();
        step = parseInt(step);
        if (step >= 0 && step < appState.animationTrace.length) {
            appState.currentStep = step;
            this.updateUI();
        }
    }

    togglePlayPause() {
        if (appState.isPlaying) {
            this.stopAnimation();
        } else {
            this.startAnimation();
        }
    }

    startAnimation() {
        if (appState.isPlaying) return;
        
        if (appState.currentStep === appState.animationTrace.length - 1) {
            appState.currentStep = 0;
        }
        
        this.ui.setPlay(true);
        this.runAnimationStep();
    }
    
    runAnimationStep() {
        if (!appState.isPlaying) return;

        const { currentStep, animationTrace, animationSpeed } = appState;

        if (currentStep < animationTrace.length - 1) {
            appState.currentStep++;
            this.updateUI();
            
            const interval = 200 / animationSpeed;
            appState.animationInterval = setTimeout(() => this.runAnimationStep(), interval);
        } else {
            this.stopAnimation();
        }
    }

    stopAnimation() {
        if (appState.animationInterval) {
            clearTimeout(appState.animationInterval);
            appState.animationInterval = null;
        }
        this.ui.setPlay(false);
    }

    setSpeed(speed) {
        appState.animationSpeed = speed;
        this.ui.updateSpeedLabel(speed);
    }

    updateUI() {
        const { animationTrace, currentStep } = appState;
        const currentStepData = animationTrace[currentStep];

        this.ui.updateVisualization(currentStepData);
        this.ui.updateControls();
    }
}

// --- ENTRY POINT ---
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AppManager();
});