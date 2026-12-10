class Node{
    #parent = null;
    #proofDirty = true;

    
    constructor(board, player,depth = -1){
        this.board = board;
        if(depth < 0){
            this.depth = this.board.countPieces(AI_CHAR) + this.board.countPieces(PLAYER_CHAR);
        }else{
            this.depth = depth;
        }
        
        this.gameFinished = 0;
        this.score = 0;
        this.searched = false;
        this.n_descendant = 0;
        this.player = player;
        if(this.board.isGameOver()){
            this.gameFinished = this.board.countPieces(AI_CHAR) - this.board.countPieces(PLAYER_CHAR);
            if(this.gameFinished === 0){
                this.gameFinished = -1; // draw is slightly negatives
                this.score = -1;
            }else if(this.gameFinished > 0){
                this.score = 10;
            }else{
                this.score = -10;
            }
            this.searched = true;
            this.n_descendant = 1;
            this.winGuaranteed = this.score > 0;
        }else{
            rows.set(board.cells);
            kernel.evaluate(player === 'o');
            this.list = [];
            this.estimated_score = [];
            const sign = player === AI_CHAR ? -1 : 1;
            for (let square = 0; square < 64; square++) {
                if (!Number.isNaN(estimates[square])) {
                    this.list.push([square >> 3, square & 7, null]);
                    this.estimated_score.push(estimates[square] * sign);
                }
            }
        }
        
        
        
    }
    getList(){
        return this.list;
    }
    detachParent() {
        this.#parent = null;
    }
    static normalizeList(scores) {
        let minScore = Infinity;
        for (let i = 0; i < scores.length; i++) {
            const v = scores[i][0];
            if (v < minScore){
                minScore = v;
            }
        }

        let total = 0;
        for (let i = 0; i < scores.length; i++) {
            const v = scores[i][0];
            scores[i][0] = v - minScore + 1;
            total += scores[i][0];
        }

        const invTotal = 1 / total;
        for (let i = 0; i < scores.length; i++) {
            scores[i][0] *= invTotal;
        }
        return scores;
    }
    static rouletteSelect(probs){
        const rndVal = Math.random();
        let cumulative = 0;
        for(let i=0; i<probs.length; i++){
            cumulative += probs[i][0];
            if(rndVal < cumulative){
                return probs[i][1];
            }
        }
        return null; // Should not reach here
    }
    scoreSelect(){
        const factor = this.player === AI_CHAR ? 1 : -1;
        const scores = [];
        for (let i = 0; i < this.list.length; i++) {
            const x = this.list[i];
            if (x[2] != null && !x[2].searched){
                scores.push([factor * x[2].score,x[2]]);
            }
        }
        if(scores.length === 0){
            return null;
        }else if(scores.length === 1){
            //this happens frequently in early game
            return scores[0][1];
        }
        return Node.rouletteSelect(Node.normalizeList(scores));
    }
    minimaxSelect(){
        let best_score = this.player === AI_CHAR ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
        let best_child = null;
        let best_index = -1;
        for (let i = 0; i < this.list.length; i++) {
            const x = this.list[i];
            if (x[2] != null){
                if(best_child === null){
                    best_child = x[2];
                }else{
                    if(this.player === AI_CHAR){
                        if(x[2].score > best_score){
                            best_score = x[2].score;
                            best_child = x[2];
                        }
                    }else{
                        if(x[2].score < best_score){
                            best_score = x[2].score;
                            best_child = x[2];
                        }
                    }
                }
            }
        }
        if(best_child === null){
            // get_a_child is minimax selection.
            best_child = this.get_a_child(true);
        }
        return best_child;
    }
    get_n_null_children(){
        let n_null_children = 0;
        for(let index = 0; index < this.list.length; index++){
            let [r,c,child] = this.list[index];
            if(child === null){
                n_null_children += 1;
            }
        }
        return n_null_children;
    }
    get_a_child(forceNullkill = false){
        const n_null_children = this.get_n_null_children();
        if(forceNullkill || n_null_children === this.list.length || (n_null_children > 0 ) ){
            let chosen_index = -1;
            let next_move_score = this.player === AI_CHAR ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
            const next_player = this.player === 'o' ? '*' : 'o';
            for (let index= 0; index < this.list.length; index++){
                let [r,c,child] = this.list[index];
                if(child === null){
                    if(this.player === AI_CHAR){
                        if(this.estimated_score[index] > next_move_score){
                            next_move_score = this.estimated_score[index];
                            chosen_index = index;
                        }
                    }else{
                        if( this.estimated_score[index] < next_move_score){
                            next_move_score = this.estimated_score[index];
                            chosen_index = index;
                        }
                    }
                }
            }
            if(chosen_index >= 0){
                let [r,c,child] = this.list[chosen_index];
                const newBoard = this.board.duplicate();
                newBoard.put(r,c,this.player);
                if(newBoard.isPuttable(next_player)){
                    child = new Node(newBoard, next_player,this.depth + 1);
                }else{
                    child = new Node(newBoard, this.player,this.depth + 1);
                }
                child.self_score = this.estimated_score[chosen_index];
                child.#parent = this;
                this.list[chosen_index][2] = child;
                for (let node = this; node && !node.#proofDirty; node = node.#parent) {
                    node.#proofDirty = true;
                }
                child.newBorn = true;
                return child;
            }
        }
        let selected_child = this.scoreSelect();
        if(selected_child === null){
            //console.log(this);
            return null;
        }
        selected_child.newBorn = false;
        return selected_child;
    }
    calculateScore(){
        let decisive = this.iswinGuaranteed();
        if(decisive !== undefined){
            if(decisive){
                return this.score = 64;
            }else{
                return this.score = -64;
            }
        }

        // normal score calculation
        this.score = 0;
        let likely_to_be_chosen = AI_CHAR === this.player ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
        let likely_to_be_chosen_index = -1;
        this.n_descendant = 1;
        if(this.get_n_null_children() === this.list.length){
            for(let index = 0; index < this.list.length; index++){
                if(this.player === AI_CHAR){
                    if(this.estimated_score[index] > likely_to_be_chosen){
                        likely_to_be_chosen = this.estimated_score[index];
                        likely_to_be_chosen_index = index;
                    }
                }else{
                    if( this.estimated_score[index] < likely_to_be_chosen){
                        likely_to_be_chosen = this.estimated_score[index];
                        likely_to_be_chosen_index = index;
                    }
                }
                //this.score += this.estimated_score[index];
            }
            this.score = likely_to_be_chosen;
        }else{
            let cnt =0;
            for(let index = 0; index < this.list.length; index++){
                let [r,c,child] = this.list[index];
                if(child){
                    this.n_descendant += child.n_descendant;
                    cnt += 1;
                    if(this.player === AI_CHAR){
                        if(child.score > likely_to_be_chosen){
                            likely_to_be_chosen = child.score;
                            likely_to_be_chosen_index = index;
                        }
                    }else{
                        if(child.score < likely_to_be_chosen){
                            likely_to_be_chosen = child.score;
                            likely_to_be_chosen_index = index;
                        }
                    }
                    //this.score += child.score * child.n_descendant / this.n_descendant;
                }
            }
            this.score = likely_to_be_chosen;
            const factor = this.list[likely_to_be_chosen_index][2].n_descendant / this.n_descendant;
            //return this.score;
            this.score = (1 - factor) * likely_to_be_chosen + factor * this.self_score;
        }
        return this.score;
        // assign child's score
        this.score = likely_to_be_chosen;// + this.board.score(AI_CHAR);
        //if(this.score > 1){
        //    this.score = 1;
        //}else if(this.score < -1){
        //    this.score = -1;
        //}
        return this.score;
    }
    _think(number_of_new_born,all_search_depth = 0){
        if(this.searched){
            this.iswinGuaranteed();
            return 0;
        }else if(number_of_new_born <= 0){
            this.calculateScore();
            return 0;
        }
        let n_null_children = this.get_n_null_children();
        let n_new_born_child = 0;
        if(all_search_depth > 0){
            number_of_new_born -= n_null_children;
            const number_of_new_born_for_children = n_null_children !== 0 ? Math.floor(number_of_new_born / n_null_children) : number_of_new_born;
            if(n_null_children > 0){
                while(n_null_children > 0){
                    let a_child = this.get_a_child(true);
                    if(a_child === null){
                        //already fully searched
                        this.calculateScore();
                        console.log("here");
                        return n_new_born_child;
                    }
                    n_new_born_child += 1;
                    if(a_child.gameFinished === 0){
                        // game is not finished, think further
                        n_new_born_child += a_child._think(number_of_new_born_for_children,all_search_depth - 1);
                    }
                    n_null_children -= 1;
                }
            }else{
                //if(!a_child.searched){
                //    n_new_born_child += a_child._think(number_of_new_born_for_children/2,all_search_depth - 1);
                //}
                let a_child = this.list[Math.floor(Math.random() * this.list.length)][2];
                if(!a_child.searched){
                    n_new_born_child += a_child._think(number_of_new_born_for_children/2,all_search_depth - 1);
                }
            }
        }else{
            while(n_new_born_child < number_of_new_born){
                //let chosen_child = Math.random() < 1/3 ? this.get_a_child() : this.minimaxSelect();
                let chosen_child = Math.random() < 9/10 ? this.get_a_child(true) : this.list[Math.floor(Math.random() * this.list.length)][2];
                //if(this.player === AI_CHAR){
                //    chosen_child = Math.random() < 7/10 ? this.get_a_child(true) : this.minimaxSelect();
                //}else{
                //    chosen_child = Math.random() < 9/10 ? this.get_a_child(true)  : this.minimaxSelect();
                //}
                
                if(chosen_child === null){
                    this.calculateScore();
                    if(this.searched){
                        return n_new_born_child;
                    }
                    chosen_child = this.get_a_child(true);
                    if(chosen_child === null){
                        console.log("Unexpected null child in _think()");
                        console.log(this);
                        return 420;
                    }      
                }
                if(chosen_child.searched || chosen_child.iswinGuaranteed() !== undefined){
                    if(chosen_child.newBorn){
                        // this child is probably the child at the end of the game
                        n_new_born_child += 1;
                        chosen_child.calculateScore();
                        break;
                    }
                }else if(chosen_child.iswinGuaranteed()){
                    // this path does not need further search
                    break;
                }
                if(chosen_child.newBorn){
                    n_new_born_child += 1;
                    let remain_new_born = number_of_new_born - n_new_born_child;
                    let new_born_for_child = Math.floor(remain_new_born / 2);
                    n_new_born_child += chosen_child._think( new_born_for_child);
                }else{
                    let remain_new_born = number_of_new_born - n_new_born_child;
                    n_new_born_child += chosen_child._think(remain_new_born);
                }
            }
        }
        if(this.depth > DEEPEST_DEPTH){
            console.log("Deepest depth reached: " + this.depth);
            DEEPEST_DEPTH = this.depth;
        }
        this.calculateScore();
        return n_new_born_child;
    }
    think(remTimeMs = 100,secretMode=false){
        if(this.iswinGuaranteed() || this.isSearched){
            return;
        }
        const startTime = Date.now();
        // this will ensure that all children are evaluated at least once
        this._think(4,1);
        if(this.depth == 4){
            let child;
            for(let index = 0; index < this.list.length; index++){
                let [r,c,_child] = this.list[index];
                if(r !== 4 && c !== 5){
                    _child.score = Number.NEGATIVE_INFINITY;
                }else{
                    child = _child;
                }
            }
            while (Date.now() - startTime < remTimeMs) {
                child._think(16,6);
            }
        }
        while (Date.now() - startTime < remTimeMs ) {
            for(let i = 0;i < this.list.length;i++){
                let [r,c,_child] = this.list[i];
                if(_child !== null){
                    _child._think(16,6);
                }else{
                    _child = this.get_a_child(true);
                    _child._think(16,6);
                }
            }
            let child = this.get_a_child(true);
            if(child !== null){
                child._think(16,6);
            }
            if(this.iswinGuaranteed()){
                break;
            }           
        }
        this.calculateScore();
    }
    iswinGuaranteed(){
        if(this.winGuaranteed !== undefined || !this.#proofDirty){
            return this.winGuaranteed;
        }
        this.#proofDirty = false;
        let allChildrenAreWinGuaranteed = this.player == AI_CHAR ? false : true;
        let all_null = true;
        this.searched = true;
        for(let [r,c,child] of this.list){
            if(child === null){
                this.searched = false;
                allChildrenAreWinGuaranteed = false;
                continue;
            }else if(!child.searched){
                this.searched = false;
                allChildrenAreWinGuaranteed = false;
            }
            all_null = false;
            const wasSearched = child.searched;
            let result = child.iswinGuaranteed();
            // The original loop reads searched before asking the child for its
            // proof. Preserve that one-pass delay on the next call as well.
            if (wasSearched !== child.searched || (result === undefined && child.#proofDirty)) {
                this.#proofDirty = true;
            }
            if(result !== undefined){
                if(this.player === AI_CHAR){
                    allChildrenAreWinGuaranteed = false;
                    if(result){
                        this.winGuaranteed = true;
                        this.searched = true;
                        this.score = 64;
                        return true;
                    }
                }else{
                    //opponent's turn
                    if(!result){
                        allChildrenAreWinGuaranteed = false;
                    }
                }
            }else{
                allChildrenAreWinGuaranteed = false;
            }
        }
        if(all_null){
            this.winGuaranteed = undefined;
            return this.winGuaranteed;
        }else if(allChildrenAreWinGuaranteed){
            this.winGuaranteed = true;
            this.searched = true;
        }
        return this.winGuaranteed;
    }

}

