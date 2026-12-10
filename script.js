function getCellSize(){
    const isSmartphone = window.innerWidth <= 800;
    return isSmartphone ? Math.floor(window.innerWidth * 0.75 / 8) : Math.floor(window.innerHeight * 0.80 / 8);
}

function updateBoard(_instance = new Board()) {
    const isSmartphone = window.innerWidth <= 800;
    let board = document.getElementById("board");
    board.innerHTML = '';
    if(isSmartphone){
        let faceEle = document.getElementById("face")
        board.style.top = faceEle.offsetTop + faceEle.height + 20 + "px";
    }
    let red_weight = Array(8).fill(null).map(() => Array(8).fill(0));
    if(document.getElementById("bgm").paused){
        document.getElementById("bgm").play();
    }
    if(_instance.renderColor === "red"){
        // weighted positions for red rendering
        // higher the value of _instance.render[r][c], redder the text
        const minVal = _instance.render.flat().reduce((a, b) => Math.min(a, b === "" ? Infinity : parseFloat(b)), Infinity);
        const maxVal = _instance.render.flat().reduce((a, b) => Math.max(a, b === "" ? -Infinity : parseFloat(b)), -Infinity);
        const adjustedScores = _instance.render.map(row => row.map(val => val === "" ? 0 
                            : (isFinite(val) ? (val - minVal) / (maxVal - minVal + 0.0001) : 1 )));
        for(let r=0; r<8; r++){
            for(let c=0; c<8; c++){
                if(_instance.render[r][c] !== ""){
                    if(_instance.render[r][c] === "∞" ){
                        red_weight[r][c] = 255;
                    }else if(_instance.render[r][c] === "-∞" ){
                        red_weight[r][c] = 0;
                    }else{
                        red_weight[r][c] = Math.floor(255 * Math.pow(adjustedScores[r][c],4.2));
                    }
                    
                }
            }
        }
    }
    const WINDOW_WIDTH = window.innerWidth;
    const CELL_SIZE = getCellSize();
    const BOARD_WIDTH = CELL_SIZE * 8;
    const CELL_SIZE_STR = `${CELL_SIZE}px`;
    const KOMA_SIZE = Math.floor(CELL_SIZE * 3 / 4);
    const KOMA_SIZE_STR = `${KOMA_SIZE}px`;
    const FONT_SIZE = `${Math.floor(CELL_SIZE * 1/2)}px`;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const cell = document.createElement("div");
            cell.id = `cell-${r}-${c}`;
            cell.className = "cell";
            cell.style.width = CELL_SIZE_STR;
            cell.style.height = CELL_SIZE_STR;
            cell.style.border = "1px solid black";
            cell.style.boxSizing = "border-box";
            cell.style.display = "inline-block";
            cell.style.verticalAlign = "top";
            cell.style.backgroundColor = (r + c) % 2 === 0 ? "#aad751" : "#a2d149";
            if(_instance._get(r,c) === 'o') {
                const piece = document.createElement("div");
                piece.style.width = KOMA_SIZE_STR;
                piece.style.height = KOMA_SIZE_STR;
                piece.style.borderRadius = "50%";
                piece.style.backgroundColor = "white";
                piece.style.margin = `${(CELL_SIZE - KOMA_SIZE) / 2}px`;

                cell.appendChild(piece);
            } else if(_instance._get(r,c) === '*') {
                const piece = document.createElement("div");
                piece.style.width = KOMA_SIZE_STR;
                piece.style.height = KOMA_SIZE_STR;
                piece.style.borderRadius = "50%";
                piece.style.backgroundColor = "black";
                piece.style.margin = `${(CELL_SIZE - KOMA_SIZE) / 2}px`;
                cell.appendChild(piece);
            } else if(_instance.render && _instance.render[r][c] !== ""){
                const text = document.createElement("div");
                text.style.position = "absolute";
                text.style.width = CELL_SIZE_STR;
                text.style.height = CELL_SIZE_STR;
                text.style.lineHeight = CELL_SIZE_STR;
                text.style.textAlign = "center";
                text.style.fontSize =  FONT_SIZE;
                
                if(_instance.renderColor === "red"){
                    const red = red_weight[r][c];
                    text.style.color = `rgb(${red},0,0)`;
                }else{
                    text.style.color = _instance.renderColor || "blue";
                }
                text.style.userSelect = "none";
                text.innerText = _instance.render[r][c];
                cell.appendChild(text);
            }
            board.appendChild(cell);
        }
        if ( r !==7){
            const br = document.createElement("div");
            br.style.clear = "both";
            board.appendChild(br);
        }
    }
    if(!isSmartphone){
        const faceEle = document.getElementById("face");
        board.style.left = `${(WINDOW_WIDTH - BOARD_WIDTH - faceEle.width ) / 2}px`;
    }
    return _instance;
}

function drawCircleAt(r,c, color="yellow",opacity=0.5){
    const board = document.getElementById("board");
    const cell  = document.getElementById(`cell-${r}-${c}`);
    if(!cell) return;
    const circle = document.createElement("div");
    const CELL_SIZE = getCellSize();
    const KOMA_SIZE = Math.floor(CELL_SIZE * 3 / 4);
    const CIRCLE_SIZE = Math.floor(KOMA_SIZE / 2);
    const CIRCLE_SIZE_STR = `${CIRCLE_SIZE}px`;
    circle.style.width = CIRCLE_SIZE_STR;
    circle.style.height = CIRCLE_SIZE_STR;
    circle.style.borderRadius = "50%";
    circle.style.backgroundColor = color;
    circle.style.opacity = opacity;
    circle.style.position = "absolute";
    circle.style.top = `${cell.offsetTop + (CELL_SIZE - CIRCLE_SIZE) / 2}px`;
    circle.style.left = `${cell.offsetLeft + (CELL_SIZE - CIRCLE_SIZE) / 2}px`;
    circle.style.pointerEvents = "none"; // To allow clicks to pass through
    board.appendChild(circle);
    return circle;
}

function renderInsideInfo(){
    const isSmartphone = window.innerWidth <= 800;
    let faceEle = document.getElementById("face");
    let ele = document.getElementById("info");
    ele.style.position = "absolute";
    ele.style.width = faceEle.width + "px";
    if (isSmartphone){
        ele.style.top = (faceEle.offsetTop + faceEle.height + 3) + "px";
    } else {
        ele.style.top = (faceEle.offsetTop + faceEle.height + 10) + "px";
    }
    ele.style.left = faceEle.offsetLeft + "px";
    progressBar.style.width = (faceEle.width - 0) + "px";
    if(AI_CHAR === '*'){
        progressBar.style.backgroundColor = "black";
    }else{
        progressBar.style.backgroundColor = "white";
    }
    
    if(HEAD.score || HEAD.depth === 4){
        let progressBar = document.getElementById("progressBar");
        let RATE = HEAD.depth === 4 ? 0.5 : HEAD.score * 0.05 + 0.5;
        RATE = Math.min(Math.max(RATE, 0), 1);
        let box = document.createElement("div");
        box.style.width = `${(1-RATE) * 100}%`;
        box.style.backgroundColor = PLAYER_CHAR === '*' ? "black" : "white";
        box.style.position = "absolute";
        box.style.left = "0px";
        box.style.height = isSmartphone ? "10px" : "20px";
        progressBar.innerHTML = '';
        progressBar.appendChild(box);
    }
   
    let leftText = document.getElementById("leftText");
    let rightText = document.getElementById("rightText");
    const PLAYER_TIME_MIN = Math.floor(PLAYER_TIME / (1000 * 60));
    const PLAYER_TIME_SEC = Math.floor((PLAYER_TIME % (1000 * 60)) / 1000);
    const AI_TIME_MIN = Math.floor(AI_TIME / (1000 * 60));
    const AI_TIME_SEC = Math.floor((AI_TIME % (1000 * 60)) / 1000);
    if(isSmartphone){
        leftText.innerHTML = "あなた " + `${currentBoard.countPieces(PLAYER_CHAR)}コマ` + "<br>"  + `${PLAYER_TIME_MIN}:${PLAYER_TIME_SEC.toString().padStart(2,'0')}` ;
        rightText.innerHTML = `${currentBoard.countPieces(AI_CHAR)}コマ` + " わたし<br>" + `${AI_TIME_MIN}:${AI_TIME_SEC.toString().padStart(2,'0')}`;
    }else{
        leftText.innerHTML = "あなた<br>" + `${PLAYER_TIME_MIN}:${PLAYER_TIME_SEC.toString().padStart(2,'0')}` + "<br>" + `${currentBoard.countPieces(PLAYER_CHAR)}コマ`;
        rightText.innerHTML = "わたし<br>" + `${AI_TIME_MIN}:${AI_TIME_SEC.toString().padStart(2,'0')}` + "<br>" + `${currentBoard.countPieces(AI_CHAR)}コマ`;
    }
    
    leftText.style.color = PLAYER_CHAR === '*' ? "black" : "white";
    rightText.style.color = AI_CHAR === '*' ? "black" : "white";
}

function insertFace(face = "normal"){
    const img = document.getElementById("face");
    const isSmartphone = window.innerWidth <= 800;
    if(isSmartphone){
        img.style.left = (window.innerWidth - img.width) / 2 + "px";
        img.src = `face/${face}-short.jpg`;
    }else{
        const board = document.getElementById("board");
        img.src = `face/${face}.jpg`;
        img.style.right = (window.innerWidth - img.width - board.width) / 2 + "px";
    }
    renderInsideInfo();
}

function playSound(id){
    const sound = document.getElementById(id);
    sound.currentTime = 0;
    sound.play();
}


let currentBoard = new Board();
let HEAD = {depth: 4, score: 0};
let PLAYER_CHAR, AI_CHAR, AI_TIME, PLAYER_TIME;
let worker, timer, thinking = false, ended = false, tickPending = false;

function startGame(player, idle = false) {
    clearInterval(timer);
    if (worker) worker.terminate();
    PLAYER_CHAR = player;
    AI_CHAR = player === '*' ? 'o' : '*';
    thinking = AI_CHAR === '*';
    ended = false;
    tickPending = true;
    const active = worker = new Worker('worker.js');
    function fail(message) {
        clearInterval(timer);
        ended = true;
        active.terminate();
        document.getElementById('versionDiv').textContent = 'AIを開始できませんでした。' + message;
    }
    active.onerror = event => { if (active === worker) fail(event.message); };
    active.onmessage = ({data}) => {
        if (active !== worker) return;
        if (data.error) { fail(data.error); return; }
        if (data.type !== 'move') tickPending = false;
        HEAD = {depth: data.depth, score: data.score};
        AI_TIME = data.aiTime;
        PLAYER_TIME = data.playerTime;
        thinking = data.thinking;
        ended = data.ended;
        if (data.board) {
            currentBoard = Object.assign(Object.create(Board.prototype), data.board);
            updateBoard(currentBoard);
        }
        renderInsideInfo();
        for (const [effect, ...args] of data.effects) {
            if (effect === 'sound') playSound(...args);
            if (effect === 'face') insertFace(...args);
            if (effect === 'circle') drawCircleAt(...args);
            if (effect === 'alert') alert(...args);
        }
        if (ended) clearInterval(timer);
    };
    active.postMessage({type: 'start', player, idle});
    timer = setInterval(() => {
        if (!tickPending && !ended) {
            tickPending = true;
            active.postMessage({type: 'tick'});
        }
    }, 100);
}

window.onload = () => {
    document.getElementById('bgm').volume = 0.3;
    document.getElementById('board').addEventListener('click', event => {
        if (ended) return;
        if (thinking) { playSound('error'); return; }
        const cell = event.target.closest('.cell');
        if (!cell) return;
        const [, r, c] = cell.id.split('-');
        worker.postMessage({type: 'move', r: Number(r), c: Number(c)});
    });
    document.getElementById('versionDiv').innerHTML = 'Version 0.5 · WASM<br> Voice by A.I.VOICE2 TSUNOSE KOTONE<br> illust by GPT-Image<br> Sound effect by 効果音ラボ';
    startGame('*', true);
};
window.onresize = () => {
    if (AI_TIME !== undefined) { updateBoard(currentBoard); renderInsideInfo(); }
};
