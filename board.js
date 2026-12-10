class Board{
    
    constructor(){
        this.cells = Array(8).fill(0);
        this._put(3,3,'o');
        this._put(4,4,'o');
        this._put(3,4,'*');
        this._put(4,3,'*');
    }
    _put(r,c,player){
        const bitSelf  = 1 << (player === '*' ? c : (c + 8));
        const bitOther = 1 << (player === '*' ? (c + 8) : c);
        this.cells[r] = (this.cells[r] & (~bitOther)) | bitSelf;
    }
    _get(r,c){
        if((this.cells[r] & (1 << c)) !== 0) return '*';
        if((this.cells[r] & (1 << (c + 8))) !== 0) return 'o';
        return ' ';
    }
    duplicate(){
        let newBoard = Object.create(Board.prototype);
        newBoard.cells = this.cells.slice();
        return newBoard;
    }
    put(r,c,player,flip=true){
        if(this._get(r,c) !== ' ') return false;
        const opponent = player === 'o' ? '*' : 'o';
        let total_flip = 0;
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],          [0, 1],
            [1, -1], [1, 0], [1, 1]
        ];
        for(const [dr, dc] of directions){
            let nr = r + dr;
            let nc = c + dc;
            let toFlip = [];
            while(nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && this._get(nr,nc) === opponent){
                toFlip.push([nr, nc]);
                nr += dr;
                nc += dc;
            }
            if(nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && this._get(nr,nc) === player && toFlip.length > 0){
                total_flip += toFlip.length;
                if(flip){
                    for(const [fr, fc] of toFlip){
                        this._put(fr, fc, player);
                    }
                }
            }
        }
        if(flip){
            this._put(r, c, player);
        }
        return total_flip;
    }
    print2Console(){
        for(let r=0; r<8; r++){
            let rowStr = "";
            for(let c=0; c<8; c++){
                rowStr += this._get(r,c);
            }
            console.log(rowStr);
        }
    }
    isPuttable(player){
        for(let r=0; r<8; r++){
            for(let c=0; c<8; c++){
                if(this._get(r,c) === ' '){
                    if(this.put(r,c,player,false)){
                        return true;
                    }
                }
            }
        }
        return false;
    }
    isGameOver(){
        return !this.isPuttable('o') && !this.isPuttable('*');
    }
    countPieces(player){
        let count = 0;
        for(let r=0; r<8; r++){
            for(let c=0; c<8; c++){
                if(this._get(r,c) === player){
                    count++;
                }
            }
        }
        return count;
    }
    setList(list,player,renderScore=false){
        this.render = Array(8).fill(null).map(() => Array(8).fill(""));
        if(renderScore){
            this.renderColor = "red";
        }else{
            this.renderColor = "blue";
        }
        for(const [r, c, val] of list){
            if(renderScore){
                if(val === Number.POSITIVE_INFINITY){
                    this.render[r][c] = "∞";
                }else if(val === Number.NEGATIVE_INFINITY){
                    this.render[r][c] = "-∞";
                }else{
                    this.render[r][c] = val.toFixed(1);
                }
            }else{
                this.render[r][c] = this.put(r,c,player,false) + "";
            }
        }
    }
};

