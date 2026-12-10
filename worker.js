importScripts('board.js', 'search.js');
let kernel, rows, estimates;
let ended = false;
let effects = [], dirty = false;
const sound = id => effects.push(['sound', id]);
const playSound = sound;
const playVoice = ids => sound(ids[Math.floor(Math.random() * ids.length)]);
const insertFace = face => effects.push(['face', face]);
const drawCircleAt = (...args) => effects.push(['circle', ...args]);
const alert = message => effects.push(['alert', message]);
function updateBoard(board) { dirty = true; return board; }
function renderInsideInfo() {}

//const DIFFICULTY_CONST = 128;
const DIFFICULTY_CONST = 5;

//const DIFFICULTY = 20;

const VOICE_ID_WIN = ["win01","win02","win03"];
const VOICE_ID_LOST = ["lost01","lost02","lost03"];
const VOICE_ID_START = ["start01","start02","start03"];
const VOICE_ID_PUT_NORMAL = ["putNormal01","putNormal02","putNormal03","putNormal04","putNormal05"];
const VOICE_ID_PUT_WINNING = ["putWinning01","putWinning02","putWinning03","putWinning04","putWinning05"];
const VOICE_ID_PUT_LAUGHING = ["putLaughing01","putLaughing02","putLaughing03","putLaughing04","putLaughing05"];
const VOICE_ID_PUT_LOSING = ["putLosing01","putLosing02","putLosing03"];
const VOICE_ID_PUT_CRYING = ["putCrying01","putCrying02","putCrying03"];
const VOICE_ID_THINKING = ["thinking01","thinking02","thinking03"];

let AI_CHAR = 'o';
let PLAYER_CHAR = '*';

let currentBoard = new Board();
let HEAD;

let CALL_ENDGAME = false;

let AI_THINKING = false;

let PLAYER_TIME = 20 * 1000 * 60;
let AI_TIME     = 20 * 1000 * 60;
let AI_TIME_LIMIT = DIFFICULTY_CONST * 1000 / 2;
let DEEP_THINK = 5;
let SECRET_THINKING = 2* DIFFICULTY_CONST * 20; // 2 * DIFFICULTY_CONST * 100 = 2*DIFFICULTY_CONST s of secret thinking
let lastTimestamp = null;

let DEEPEST_DEPTH = 0;

function frameUpdate(){
    if(CALL_ENDGAME){
        CALL_ENDGAME = false;
        gameEnded();
        currentBoard = updateBoard(currentBoard);
        AI_THINKING = false;
        AI_GOT_ANSWER = false;
        return;
    }else if(AI_THINKING){
        HEAD.think(200); //think for 100 ms per frame
        r_c_score_list = [];
        for(const [r,c,child] of HEAD.list){
            if(child){
                if(child.iswinGuaranteed()){
                    r_c_score_list.push([r,c,Number.POSITIVE_INFINITY]);
                    AI_TIME_LIMIT = 0; // stop thinking
                }else{
                    r_c_score_list.push([r,c,child.score]);
                }
                
            }
        }
        
        const d = new Date();
        const currentTimestamp = d.getTime();
        AI_TIME_LIMIT -= currentTimestamp - lastTimestamp;
        AI_TIME -= currentTimestamp - lastTimestamp;
        lastTimestamp = currentTimestamp;

        if(AI_TIME_LIMIT > 0 && !HEAD.searched){
            currentBoard.setList(r_c_score_list, AI_CHAR, true);
            playSound("kyupi");
            currentBoard = updateBoard(currentBoard);
            //renderInsideInfo();
        }else{
            currentBoard.render = null;
            currentBoard.renderColor = null;
            AI_THINKING = false;
            r_c_score_list = [];
            let SCORE = Number.NaN;
            max_index = -1;
            AI_TIME_LIMIT = DIFFICULTY_CONST * 1000;
            if(HEAD.iswinGuaranteed()){
                SCORE = Number.POSITIVE_INFINITY;
                for(index = 0; index < HEAD.list.length; index++){
                    const [r,c,child] = HEAD.list[index];
                    if(child !== null && child.iswinGuaranteed()){
                        max_index = index;
                        SCORE = 64;
                        break;
                    }
                }
            }
            if(max_index < 0){
                SCORE = Number.NEGATIVE_INFINITY;
                for(index = 0; index < HEAD.list.length; index++){
                    const [r,c,child] = HEAD.list[index];
                    r_c_score_list.push([r,c,child.score]);
                    if(child.iswinGuaranteed()){
                        SCORE = 64.0;
                        max_index = index;
                        break;
                    }
                    if(child.score > SCORE){
                        SCORE = child.score;
                        max_index = index;
                    }
                }
            }
            if( ! HEAD.list[max_index][2].searched 
                && HEAD.list[max_index][2].n_descendant <= DIFFICULTY_CONST*200 // only deep think when the subtree is small
                && DEEP_THINK > 0       // only deep think once per turn
                && HEAD.depth > 12 // do not deep think in early game
            ){
                // continue thinking. This is allowed only once per turn.
                AI_THINKING = true;
                AI_TIME_LIMIT = 1.5*DIFFICULTY_CONST * 1000;
                playVoice(VOICE_ID_THINKING);
                DEEP_THINK -= 1;
                return;
            }
            //console.log(JSON.parse(JSON.stringify(HEAD)));
            DEEP_THINK = 1; // reset deep think allowance for next turn
            const r = HEAD.list[max_index][0];
            const c = HEAD.list[max_index][1];
            currentBoard.put(r, c, AI_CHAR);
            playSound("pon");
            console.log("depth: ", HEAD.depth);
            console.log(r,c,":",SCORE, RATE,HEAD.list[max_index][2].n_descendant);
            HEAD = HEAD.list[max_index][2];
            HEAD.detachParent();
            if(currentBoard.isGameOver()){
                CALL_ENDGAME = true;
                currentBoard = updateBoard(currentBoard);
                AI_THINKING = false;
                return;
            }

            if(currentBoard.isPuttable(PLAYER_CHAR)){
                AI_THINKING = false;
                const d = new Date();
                lastTimestamp = d.getTime();
                //HEAD.board.print2Console();
                currentBoard.setList(HEAD.getList(), PLAYER_CHAR, false);
                SECRET_THINKING = 100;
                //SCORE *= HEAD.depth / 64;
                if(HEAD.depth > 6){
                    if(SCORE >= 10){
                        insertFace("laugh");
                        playVoice(VOICE_ID_PUT_LAUGHING);
                    } else if(SCORE < -10){
                        insertFace("cry");
                        playVoice(VOICE_ID_PUT_CRYING);
                    } else if(SCORE > 1){
                        insertFace("smile");
                        playVoice(VOICE_ID_PUT_WINNING);
                    } else if(SCORE < -1){
                        insertFace("confused");
                        playVoice(VOICE_ID_PUT_LOSING);
                    } else {
                        insertFace("normal");
                        playVoice(VOICE_ID_PUT_NORMAL);
                    }
                }
            }else{
                AI_THINKING = true;
                playSound("noMove");
            }
            
            currentBoard = updateBoard(currentBoard);
            renderInsideInfo();
            drawCircleAt(r, c, "red", 0.5);
        }
    }else if(lastTimestamp != null){
        //player is thinking
        const d = new Date();
        const currentTimestamp = d.getTime();
        PLAYER_TIME -= currentTimestamp - lastTimestamp;
        lastTimestamp = currentTimestamp;
        if(PLAYER_TIME <= 0){
            gameEnded(true);
            AI_THINKING = false;
            return;
        }
        // secretly let AI think in the background
        if(SECRET_THINKING > 0){
            HEAD.think(50, true);
            //HEAD.calculateScore();
            console.log("secretly thinking...");
            SECRET_THINKING -= 1;
        }
        renderInsideInfo();
    }
}

function gameEnded(timeUp = false){
    ended = true;
    renderInsideInfo();
    
    if(timeUp){
        insertFace("confused");
        playSound("lose");
        alert("Time Up!!\nあなたの負けです...");
        lastTimestamp = null;
        return;
    }
    const pCount = currentBoard.countPieces(PLAYER_CHAR);
    const aiCount = currentBoard.countPieces(AI_CHAR);
    let result = '';
    if(pCount > aiCount){
        result = 'あなたの勝ち...おめでとう！';
        playSound("win");
        playVoice(VOICE_ID_LOST);
    } else if(pCount < aiCount){
        result = '私の勝ち！';
        playSound("lose");
        playVoice(VOICE_ID_WIN);
    } else {
        result = "なんと...引き分け！";
        playSound("win");
    }
    alert(`Game Over!!\nわたしのスコア: ${aiCount}\nあなたのスコア: ${pCount}\n${result}`);
    lastTimestamp = null;
}

function playerInput(r, c) {
    if (ended || CALL_ENDGAME || r < 0 || r >= 8 || c < 0 || c >= 8) return;
    if(AI_THINKING) {
        console.log("AI is thinking, please wait.");
        playSound("error");
        return;
    }
    console.log(`Clicked on row ${r}, column ${c}`);
    const newBoard = currentBoard.duplicate();
    if(newBoard.put(r, c, PLAYER_CHAR)){
        playSound("kako");
        currentBoard = newBoard;
        currentBoard = updateBoard(currentBoard);
        HEAD.think(10,true); // this is to avoid null 
        let tmp = HEAD.list.find(x => x[0] === r && x[1] === c)[2];
        if(tmp === null){
            console.log("This must not be happning...");
            HEAD.board.print2Console();
            console.log(JSON.parse(JSON.stringify(HEAD)));
        }
        HEAD = tmp;
        HEAD.detachParent();
        if(currentBoard.isGameOver()){
            CALL_ENDGAME = true;
            return;
        }
        if(currentBoard.isPuttable(AI_CHAR)){
            AI_THINKING = true;
            const d = new Date();
            const currentTimestamp = d.getTime();
            if(lastTimestamp != null){
                PLAYER_TIME -= (currentTimestamp - (lastTimestamp || currentTimestamp));
            }
            lastTimestamp = currentTimestamp;
        }else{
            console.log("Opponent has no moves, your turn again.");
            currentBoard.setList(HEAD.getList(), PLAYER_CHAR, false);
            currentBoard = updateBoard(currentBoard);
        }
    } else {
        console.log("Invalid move");
        playSound("error");
    }
}


function startGame(playerChar){
    PLAYER_CHAR = playerChar;
    AI_CHAR = playerChar === 'o' ? '*' : 'o';
    insertFace("normal");
    playVoice(VOICE_ID_START);
    currentBoard = new Board();
    HEAD = new Node(currentBoard, '*');
    AI_TIME    = 20 * 1000 * 60;
    PLAYER_TIME= 20 * 1000 * 60;
    const d = new Date();
    lastTimestamp = d.getTime();
    RATE = 0.5;
    if(AI_CHAR === '*'){
        AI_THINKING = true;
    }else{
        currentBoard.setList(HEAD.getList(), PLAYER_CHAR, false);
        HEAD.think(50,true);
    }
    currentBoard = updateBoard(currentBoard);
    renderInsideInfo();
    DEEPEST_DEPTH = 1;
}


const ready = (async () => {
    const response = await fetch('board.wasm');
    if (!response.ok) throw Error('board.wasm HTTP ' + response.status);
    const module = await WebAssembly.instantiate(await response.arrayBuffer(), {});
    kernel = module.instance.exports;
    rows = new Uint16Array(kernel.memory.buffer, kernel.buffer.value, 8);
    estimates = new Float64Array(kernel.memory.buffer, kernel.buffer.value + 16, 64);
    Board.prototype.isPuttable = function(player) {
        rows.set(this.cells);
        return !!kernel.canMove(player === 'o');
    };
})();

onmessage = async ({data}) => {
    try {
        await ready;
        if (data.type === 'start') {
            startGame(data.player);
            if (data.idle) lastTimestamp = null;
        } else if (data.type === 'move') {
            playerInput(data.r, data.c);
        } else if (!ended) {
            frameUpdate();
        }
        postMessage({board: dirty ? currentBoard : null, effects,
            score: HEAD.score, depth: HEAD.depth, aiTime: AI_TIME,
            playerTime: PLAYER_TIME, thinking: AI_THINKING, ended, type: data.type});
        dirty = false;
        effects = [];
    } catch (error) {
        postMessage({error: String(error.stack || error)});
    }
};
