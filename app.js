(() => {
  const PIECES = {
    wK: 'assets/pieces/wK.svg', wQ: 'assets/pieces/wQ.svg', wR: 'assets/pieces/wR.svg', wB: 'assets/pieces/wB.svg', wN: 'assets/pieces/wN.svg', wP: 'assets/pieces/wP.svg',
    bK: 'assets/pieces/bK.svg', bQ: 'assets/pieces/bQ.svg', bR: 'assets/pieces/bR.svg', bB: 'assets/pieces/bB.svg', bN: 'assets/pieces/bN.svg', bP: 'assets/pieces/bP.svg',
  };
  const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const modeLabelEl = document.getElementById('modeLabel');
  const moveListEl = document.getElementById('moveList');
  const moveCountEl = document.getElementById('moveCount');
  const capturedByWhiteEl = document.getElementById('capturedByWhite');
  const capturedByBlackEl = document.getElementById('capturedByBlack');
  const materialEl = document.getElementById('material');
  const gameBannerEl = document.getElementById('gameBanner');
  const themeSelect = document.getElementById('themeSelect');
  const soundToggle = document.getElementById('soundToggle');
  let audioCtx = null;
  const modeSelect = document.getElementById('modeSelect');
  const difficultySelect = document.getElementById('difficultySelect');
  const difficultyWrap = document.getElementById('difficultyWrap');

  let state = createInitialState();
  let selected = null;
  let legalForSelected = [];
  let flipped = false;
  let historyStack = []; // for undo
  let pendingPromotion = null;
  let animateTo = null;
  let animateCapture = false;
  let suppressClick = false;
  let hintMove = null;
  let dragDidMove = false;
  let animateEntrance = true;

  function createInitialState() {
    return {
      board: [
        ['bR','bN','bB','bQ','bK','bB','bN','bR'],
        ['bP','bP','bP','bP','bP','bP','bP','bP'],
        [null,null,null,null,null,null,null,null],
        [null,null,null,null,null,null,null,null],
        [null,null,null,null,null,null,null,null],
        [null,null,null,null,null,null,null,null],
        ['wP','wP','wP','wP','wP','wP','wP','wP'],
        ['wR','wN','wB','wQ','wK','wB','wN','wR'],
      ],
      turn: 'w',
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null, // {r,c}
      halfmove: 0,
      fullmove: 1,
      moves: [],
      capturedByWhite: [],
      capturedByBlack: [],
      lastMove: null,
      gameOver: null, // {type, winner?}
    };
  }

  function cloneState(s) {
    return {
      board: s.board.map(row => row.slice()),
      turn: s.turn,
      castling: { ...s.castling },
      enPassant: s.enPassant ? { ...s.enPassant } : null,
      halfmove: s.halfmove,
      fullmove: s.fullmove,
      moves: s.moves.slice(),
      capturedByWhite: s.capturedByWhite.slice(),
      capturedByBlack: s.capturedByBlack.slice(),
      lastMove: s.lastMove ? { ...s.lastMove } : null,
      gameOver: s.gameOver ? { ...s.gameOver } : null,
    };
  }

  function inside(r,c){ return r>=0 && r<8 && c>=0 && c<8; }
  function colorOf(piece){ return piece ? piece[0] : null; }
  function typeOf(piece){ return piece ? piece[1].toLowerCase() : null; }
  function other(color){ return color === 'w' ? 'b' : 'w'; }

  function findKing(board, color) {
    for (let r=0;r<8;r++) for (let c=0;c<8;c++) if (board[r][c] === color + 'K') return {r,c};
    return null;
  }

  function isSquareAttacked(board, r, c, byColor) {
    // Pawns
    const pawnDir = byColor === 'w' ? 1 : -1; // white pawns attack "up" board (toward decreasing r? wait)
    // Board orientation: row 0 is black back rank, row 7 is white back rank.
    // White pawns move from row 6 to 5 (dir -1). They attack diagonally -1 row.
    const pDir = byColor === 'w' ? 1 : -1; // squares that would contain a white pawn attacking (r,c) are (r+1, c┬▒1)
    for (const dc of [-1,1]) {
      const rr = r + pDir, cc = c + dc;
      if (inside(rr,cc) && board[rr][cc] === byColor + 'P') return true;
    }
    // Knights
    const knightMoves = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [dr,dc] of knightMoves) {
      const rr=r+dr, cc=c+dc;
      if (inside(rr,cc) && board[rr][cc] === byColor + 'N') return true;
    }
    // Kings
    for (let dr=-1; dr<=1; dr++) for (let dc=-1; dc<=1; dc++) {
      if (dr===0 && dc===0) continue;
      const rr=r+dr, cc=c+dc;
      if (inside(rr,cc) && board[rr][cc] === byColor + 'K') return true;
    }
    // Sliding pieces
    const dirsB = [[-1,-1],[-1,1],[1,-1],[1,1]];
    for (const [dr,dc] of dirsB) {
      let rr=r+dr, cc=c+dc;
      while (inside(rr,cc)) {
        const p = board[rr][cc];
        if (p) { if (colorOf(p) === byColor && (typeOf(p) === 'b' || typeOf(p) === 'q')) return true; break; }
        rr+=dr; cc+=dc;
      }
    }
    const dirsR = [[-1,0],[1,0],[0,-1],[0,1]];
    for (const [dr,dc] of dirsR) {
      let rr=r+dr, cc=c+dc;
      while (inside(rr,cc)) {
        const p = board[rr][cc];
        if (p) { if (colorOf(p) === byColor && (typeOf(p) === 'r' || typeOf(p) === 'q')) return true; break; }
        rr+=dr; cc+=dc;
      }
    }
    return false;
  }

  function inCheck(board, color) {
    const k = findKing(board, color);
    if (!k) return false;
    return isSquareAttacked(board, k.r, k.c, other(color));
  }

  function generatePseudoMoves(s, r, c) {
    const piece = s.board[r][c];
    if (!piece) return [];
    const color = colorOf(piece);
    const type = typeOf(piece);
    const moves = [];
    const add = (rr,cc, extra={}) => { if (inside(rr,cc)) moves.push({from:{r,c}, to:{r:rr,c:cc}, piece, ...extra}); };

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;
      // forward
      if (inside(r+dir,c) && !s.board[r+dir][c]) {
        if (r+dir === promoRow) add(r+dir,c,{promotion:'q'});
        else {
          add(r+dir,c);
          if (r === startRow && !s.board[r+2*dir][c]) add(r+2*dir,c,{doublePawn:true});
        }
      }
      // captures
      for (const dc of [-1,1]) {
        const rr=r+dir, cc=c+dc;
        if (!inside(rr,cc)) continue;
        const target = s.board[rr][cc];
        if (target && colorOf(target) !== color) {
          if (rr === promoRow) add(rr,cc,{promotion:'q', capture:target});
          else add(rr,cc,{capture:target});
        }
        // en passant
        if (s.enPassant && s.enPassant.r === rr && s.enPassant.c === cc) {
          add(rr,cc,{enPassant:true, capture: other(color)+'P'});
        }
      }
    } else if (type === 'n') {
      const dels = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
      for (const [dr,dc] of dels) {
        const rr=r+dr, cc=c+dc;
        if (!inside(rr,cc)) continue;
        const t = s.board[rr][cc];
        if (!t || colorOf(t) !== color) add(rr,cc,{capture:t||undefined});
      }
    } else if (type === 'k') {
      for (let dr=-1; dr<=1; dr++) for (let dc=-1; dc<=1; dc++) {
        if (dr===0 && dc===0) continue;
        const rr=r+dr, cc=c+dc;
        if (!inside(rr,cc)) continue;
        const t = s.board[rr][cc];
        if (!t || colorOf(t) !== color) add(rr,cc,{capture:t||undefined});
      }
      // castling
      if (!inCheck(s.board, color)) {
        if (color === 'w') {
          if (s.castling.wK && !s.board[7][5] && !s.board[7][6] && !isSquareAttacked(s.board,7,5,'b') && !isSquareAttacked(s.board,7,6,'b')) add(7,6,{castle:'K'});
          if (s.castling.wQ && !s.board[7][1] && !s.board[7][2] && !s.board[7][3] && !isSquareAttacked(s.board,7,3,'b') && !isSquareAttacked(s.board,7,2,'b')) add(7,2,{castle:'Q'});
        } else {
          if (s.castling.bK && !s.board[0][5] && !s.board[0][6] && !isSquareAttacked(s.board,0,5,'w') && !isSquareAttacked(s.board,0,6,'w')) add(0,6,{castle:'K'});
          if (s.castling.bQ && !s.board[0][1] && !s.board[0][2] && !s.board[0][3] && !isSquareAttacked(s.board,0,3,'w') && !isSquareAttacked(s.board,0,2,'w')) add(0,2,{castle:'Q'});
        }
      }
    } else {
      const dirs = type === 'b' ? [[-1,-1],[-1,1],[1,-1],[1,1]]
                 : type === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]]
                 : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr,dc] of dirs) {
        let rr=r+dr, cc=c+dc;
        while (inside(rr,cc)) {
          const t = s.board[rr][cc];
          if (!t) { add(rr,cc); }
          else { if (colorOf(t) !== color) add(rr,cc,{capture:t}); break; }
          rr+=dr; cc+=dc;
        }
      }
    }
    return moves;
  }

  function makeMove(s, move) {
    const n = cloneState(s);
    const b = n.board;
    const piece = move.piece;
    const color = colorOf(piece);
    const from = move.from, to = move.to;
    let captured = b[to.r][to.c];

    // en passant capture
    if (move.enPassant) {
      const capR = color === 'w' ? to.r + 1 : to.r - 1;
      captured = b[capR][to.c];
      b[capR][to.c] = null;
    }

    b[to.r][to.c] = move.promotion ? (color + move.promotion.toUpperCase()) : piece;
    b[from.r][from.c] = null;

    // castling rook move
    if (move.castle) {
      if (move.castle === 'K') { b[to.r][5] = b[to.r][7]; b[to.r][7] = null; }
      if (move.castle === 'Q') { b[to.r][3] = b[to.r][0]; b[to.r][0] = null; }
    }

    // update castling rights
    if (piece === 'wK') { n.castling.wK = false; n.castling.wQ = false; }
    if (piece === 'bK') { n.castling.bK = false; n.castling.bQ = false; }
    if (piece === 'wR' && from.r === 7 && from.c === 0) n.castling.wQ = false;
    if (piece === 'wR' && from.r === 7 && from.c === 7) n.castling.wK = false;
    if (piece === 'bR' && from.r === 0 && from.c === 0) n.castling.bQ = false;
    if (piece === 'bR' && from.r === 0 && from.c === 7) n.castling.bK = false;
    if (captured === 'wR' && to.r === 7 && to.c === 0) n.castling.wQ = false;
    if (captured === 'wR' && to.r === 7 && to.c === 7) n.castling.wK = false;
    if (captured === 'bR' && to.r === 0 && to.c === 0) n.castling.bQ = false;
    if (captured === 'bR' && to.r === 0 && to.c === 7) n.castling.bK = false;

    // en passant target
    if (move.doublePawn) {
      n.enPassant = { r: (from.r + to.r) / 2, c: from.c };
    } else {
      n.enPassant = null;
    }

    // halfmove/fullmove
    if (typeOf(piece) === 'p' || captured) n.halfmove = 0; else n.halfmove++;
    if (color === 'b') n.fullmove++;

    if (captured) {
      if (color === 'w') n.capturedByWhite.push(captured);
      else n.capturedByBlack.push(captured);
    }

    n.lastMove = { from: { ...from }, to: { ...to } };
    n.turn = other(color);
    n.moves.push(toNotation(move, captured));
    return n;
  }

  function legalMovesForSquare(s, r, c) {
    const piece = s.board[r][c];
    if (!piece || colorOf(piece) !== s.turn) return [];
    const pseudo = generatePseudoMoves(s, r, c);
    return pseudo.filter(m => {
      const next = makeMove(s, m);
      return !inCheck(next.board, colorOf(piece));
    });
  }

  function allLegalMoves(s, color = s.turn) {
    const moves = [];
    for (let r=0;r<8;r++) for (let c=0;c<8;c++) {
      const p = s.board[r][c];
      if (p && colorOf(p) === color) {
        const pseudo = generatePseudoMoves(s, r, c);
        for (const m of pseudo) {
          const next = makeMove(s, m);
          if (!inCheck(next.board, color)) moves.push(m);
        }
      }
    }
    return moves;
  }

  function squareName(r,c) {
    return 'abcdefgh'[c] + (8 - r);
  }

  function toNotation(move, captured) {
    const piece = move.piece;
    const type = typeOf(piece);
    if (move.castle === 'K') return 'O-O';
    if (move.castle === 'Q') return 'O-O-O';
    const p = type === 'p' ? '' : type.toUpperCase();
    const cap = (captured || move.enPassant) ? 'x' : '';
    const fromFile = type === 'p' && (captured || move.enPassant) ? 'abcdefgh'[move.from.c] : '';
    const promo = move.promotion ? '=Q' : '';
    return `${p}${fromFile}${cap}${squareName(move.to.r, move.to.c)}${promo}`;
  }

  function gameStatus(s) {
    const moves = allLegalMoves(s, s.turn);
    if (moves.length === 0) {
      if (inCheck(s.board, s.turn)) return { type: 'checkmate', winner: other(s.turn) };
      return { type: 'stalemate' };
    }
    if (inCheck(s.board, s.turn)) return { type: 'check' };
    return { type: 'normal' };
  }

  // --- Simple AI ---
  function evaluateBoard(s) {
    let score = 0;
    for (let r=0;r<8;r++) for (let c=0;c<8;c++) {
      const p = s.board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[typeOf(p)] || 0;
      const center = (3.5 - Math.abs(3.5 - r)) * 2 + (3.5 - Math.abs(3.5 - c)) * 2;
      const pst = center;
      score += (colorOf(p) === 'w' ? 1 : -1) * (val + pst);
    }
    return score;
  }

  function minimax(s, depth, alpha, beta, maximizing) {
    const status = gameStatus(s);
    if (status.type === 'checkmate') return maximizing ? -99999 + (10-depth) : 99999 - (10-depth);
    if (status.type === 'stalemate') return 0;
    if (depth === 0) return evaluateBoard(s);

    const moves = allLegalMoves(s, s.turn);
    // simple ordering: captures first
    moves.sort((a,b) => ((b.capture?1:0) - (a.capture?1:0)));

    if (maximizing) {
      let best = -Infinity;
      for (const m of moves) {
        const val = minimax(makeMove(s,m), depth-1, alpha, beta, false);
        if (val > best) best = val;
        if (val > alpha) alpha = val;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const m of moves) {
        const val = minimax(makeMove(s,m), depth-1, alpha, beta, true);
        if (val < best) best = val;
        if (val < beta) beta = val;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  function pickAiMove(s) {
    const moves = allLegalMoves(s, s.turn);
    if (moves.length === 0) return null;
    const difficulty = Number(difficultySelect.value);
    const depth = difficulty === 1 ? 1 : difficulty === 2 ? 2 : 3;
    const maximizing = s.turn === 'w';

    // add a bit of randomness for easy mode
    if (difficulty === 1 && Math.random() < 0.35) {
      return moves[Math.floor(Math.random() * moves.length)];
    }

    let bestMove = moves[0];
    let bestScore = maximizing ? -Infinity : Infinity;
    for (const m of moves) {
      const score = minimax(makeMove(s, m), depth - 1, -Infinity, Infinity, !maximizing);
      const jitter = Math.random() * 8; // tiny randomness
      const sScore = score + jitter;
      if (maximizing ? sScore > bestScore : sScore < bestScore) {
        bestScore = sScore;
        bestMove = m;
      }
    }
    return bestMove;
  }

  function isAiTurn() {
    const mode = modeSelect.value;
    if (mode === 'local') return false;
    if (mode === 'ai-white') return state.turn === 'b';
    if (mode === 'ai-black') return state.turn === 'w';
    return false;
  }

  // --- UI ---
  function render() {
    boardEl.innerHTML = '';
    const status = gameStatus(state);
    let text = '';
    if (status.type === 'checkmate') text = `Checkmate ΓÇö ${status.winner === 'w' ? 'White' : 'Black'} wins`;
    else if (status.type === 'stalemate') text = 'Stalemate ΓÇö draw';
    else if (status.type === 'check') text = `${state.turn === 'w' ? 'White' : 'Black'} to move (check)`;
    else text = `${state.turn === 'w' ? 'White' : 'Black'} to move`;
    statusEl.textContent = text;
    statusEl.style.color = status.type === 'checkmate' ? '#b54a3c' : status.type === 'check' ? '#b45309' : '';

    modeLabelEl.textContent = modeSelect.value === 'local' ? 'Mode: Play a friend' : `Mode: vs Computer (${modeSelect.value === 'ai-white' ? 'you play White' : 'you play Black'})`;
    difficultyWrap.style.display = modeSelect.value === 'local' ? 'none' : 'flex';

    const kingInCheck = status.type === 'check' || status.type === 'checkmate' ? findKing(state.board, state.turn) : null;

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;
        const piece = state.board[r][c];
        const sq = document.createElement('button');
        sq.type = 'button';
        sq.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        sq.dataset.r = String(r);
        sq.dataset.c = String(c);
        sq.setAttribute('aria-label', squareName(r,c));

        if (selected && selected.r === r && selected.c === c) sq.classList.add('selected');
        if (state.lastMove && (state.lastMove.from.r === r && state.lastMove.from.c === c)) sq.classList.add('last-move', 'last-from');
        if (state.lastMove && (state.lastMove.to.r === r && state.lastMove.to.c === c)) sq.classList.add('last-move', 'last-to');
        if (kingInCheck && kingInCheck.r === r && kingInCheck.c === c) sq.classList.add('in-check');
        if (animateTo && animateTo.r === r && animateTo.c === c && animateCapture) {
          sq.classList.add('capture-hit');
          const burst = document.createElement('span');
          burst.className = 'capture-burst';
          sq.appendChild(burst);
        }
        if (hintMove && hintMove.from.r === r && hintMove.from.c === c) sq.classList.add('hint-from');
        if (hintMove && hintMove.to.r === r && hintMove.to.c === c) sq.classList.add('hint-to');

        // coordinates
        const showRank = vc === 0;
        const showFile = vr === 7;
        if (showRank) {
          const rank = document.createElement('span');
          rank.className = 'coord rank';
          rank.textContent = String(8 - r);
          sq.appendChild(rank);
        }
        if (showFile) {
          const file = document.createElement('span');
          file.className = 'coord file';
          file.textContent = 'abcdefgh'[c];
          sq.appendChild(file);
        }

        // legal move indicator
        const legal = legalForSelected.find(m => m.to.r === r && m.to.c === c);
        if (legal) {
          if (piece) {
            const ring = document.createElement('span');
            ring.className = 'capture-ring';
            sq.appendChild(ring);
          } else {
            const dot = document.createElement('span');
            dot.className = 'dot';
            sq.appendChild(dot);
          }
        }

        if (piece) {
          const img = document.createElement('img');
          img.className = 'piece' + (animateTo && animateTo.r === r && animateTo.c === c ? ' just-moved' : '');
          img.src = PIECES[piece];
          img.alt = piece;
          const canDrag = !state.gameOver && !isAiTurn() && !pendingPromotion && colorOf(piece) === state.turn;
          img.draggable = canDrag;
          img.addEventListener('dragstart', (e) => {
            if (!canDrag) { e.preventDefault(); return; }
            hintMove = null;
            dragDidMove = false;
            selected = {r,c};
            legalForSelected = legalMovesForSquare(state, r, c);
            e.dataTransfer?.setData('text/plain', `${r},${c}`);
            if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
            img.classList.add('dragging');
            // show highlights without rebuilding DOM (rebuild breaks drag)
            boardEl.querySelectorAll('.square').forEach(el => el.classList.remove('selected','drag-over'));
            sq.classList.add('selected');
            boardEl.querySelectorAll('.dot,.capture-ring').forEach(el => el.remove());
            for (const m of legalForSelected) {
              const target = boardEl.querySelector('.square[data-r="'+m.to.r+'"][data-c="'+m.to.c+'"]');
              if (!target) continue;
              const hasPiece = !!state.board[m.to.r][m.to.c];
              const mark = document.createElement('span');
              mark.className = hasPiece ? 'capture-ring' : 'dot';
              target.appendChild(mark);
            }
          });
          img.addEventListener('dragend', () => {
            img.classList.remove('dragging');
            // only re-render if no move happened (a move already rendered)
            if (!dragDidMove && !suppressClick) render();
          });
          sq.appendChild(img);
        }

        sq.addEventListener('dragover', (e) => {
          if (legalForSelected.some(m => m.to.r === r && m.to.c === c)) {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
            sq.classList.add('drag-over');
          }
        });
        sq.addEventListener('dragleave', () => sq.classList.remove('drag-over'));
        sq.addEventListener('drop', (e) => {
          e.preventDefault();
          sq.classList.remove('drag-over');
          const move = legalForSelected.find(m => m.to.r === r && m.to.c === c);
          if (move) {
            suppressClick = true;
            dragDidMove = true;
            setTimeout(() => { suppressClick = false; }, 0);
            if (move.promotion) { pendingPromotion = move; openPromoModal(); render(); return; }
            playMove(move);
          } else {
            dragDidMove = false;
          }
        });

        sq.addEventListener('click', () => onSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }

    // moves list
    moveListEl.innerHTML = '';
    for (let i = 0; i < state.moves.length; i += 2) {
      const li = document.createElement('li');
      const white = state.moves[i] || '';
      const black = state.moves[i + 1] || '';
      li.textContent = `${Math.floor(i/2) + 1}. ${white}${black ? '  ' + black : ''}`;
      moveListEl.appendChild(li);
    }
    moveListEl.scrollTop = moveListEl.scrollHeight;
    moveCountEl.textContent = `${state.moves.length} move${state.moves.length === 1 ? '' : 's'}`;

    const renderCaptured = (el, pieces, popLast) => {
      el.innerHTML = '';
      if (!pieces.length) { el.textContent = '—'; return; }
      pieces.forEach((p, idx) => {
        const img = document.createElement('img');
        img.src = PIECES[p];
        img.alt = p;
        img.className = 'captured-img' + (popLast && idx === pieces.length - 1 ? ' pop' : '');
        img.draggable = false;
        el.appendChild(img);
      });
    };
    const wasCaptureAnim = !!animateCapture;
    renderCaptured(capturedByWhiteEl, state.capturedByWhite, wasCaptureAnim && state.turn === 'b');
    renderCaptured(capturedByBlackEl, state.capturedByBlack, wasCaptureAnim && state.turn === 'w');

    const mat = materialBalance(state);
    materialEl.textContent = mat === 0 ? 'Even' : (mat > 0 ? `White +${mat}` : `Black +${Math.abs(mat)}`);

    if (status.type === 'checkmate') {
      gameBannerEl.textContent = `Checkmate ΓÇö ${status.winner === 'w' ? 'White' : 'Black'} wins`;
      gameBannerEl.className = 'game-banner show win';
    } else if (status.type === 'stalemate') {
      gameBannerEl.textContent = 'Stalemate ΓÇö Draw';
      gameBannerEl.className = 'game-banner show draw';
    } else {
      gameBannerEl.textContent = '';
      gameBannerEl.className = 'game-banner';
    }

    animateTo = null;
    animateCapture = false;
    saveGame();
  }

  function applyTheme() {
    boardEl.classList.remove('theme-wood','theme-classic','theme-green','theme-slate');
    boardEl.classList.add('theme-' + (themeSelect.value || 'wood'));
  }

  function playSound(type) {
    if (!soundToggle.checked) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      if (type === 'move') { o.type='sine'; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(160, now+0.08); g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now+0.1); o.start(now); o.stop(now+0.1); }
      else if (type === 'capture') { o.type='triangle'; o.frequency.setValueAtTime(140, now); o.frequency.exponentialRampToValueAtTime(90, now+0.12); g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now+0.14); o.start(now); o.stop(now+0.14); }
      else if (type === 'check') { o.type='square'; o.frequency.setValueAtTime(520, now); o.frequency.exponentialRampToValueAtTime(320, now+0.12); g.gain.setValueAtTime(0.03, now); g.gain.exponentialRampToValueAtTime(0.001, now+0.14); o.start(now); o.stop(now+0.14); }
      else if (type === 'gameover') { o.type='sine'; o.frequency.setValueAtTime(440, now); o.frequency.setValueAtTime(330, now+0.12); o.frequency.setValueAtTime(262, now+0.24); g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now+0.4); o.start(now); o.stop(now+0.4); }
    } catch {}
  }

  const SAVE_KEY = 'openchess-save-v1';
  function saveGame() {
    try {
      const data = {
        version: 1,
        state,
        historyStack,
        mode: modeSelect.value,
        difficulty: difficultySelect.value,
        theme: themeSelect.value,
        sound: soundToggle.checked,
        flipped
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {}
  }
  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 || !data.state || !data.state.board) return false;
      // basic shape validation
      if (!Array.isArray(data.state.board) || data.state.board.length !== 8) return false;
      state = data.state;
      historyStack = Array.isArray(data.historyStack) ? data.historyStack : [];
      if (typeof data.mode === 'string') modeSelect.value = data.mode;
      if (typeof data.difficulty === 'string') difficultySelect.value = data.difficulty;
      if (typeof data.theme === 'string') themeSelect.value = data.theme;
      if (typeof data.sound === 'boolean') soundToggle.checked = data.sound;
      if (typeof data.flipped === 'boolean') flipped = data.flipped;
      selected = null; legalForSelected = []; pendingPromotion = null; hintMove = null; animateTo = null; animateCapture = false;
      return true;
    } catch { return false; }
  }

  function suggestMove() {
    const moves = allLegalMoves(state, state.turn);
    if (moves.length === 0) return null;
    // use a stronger fixed depth for hints
    const depth = 3;
    const maximizing = state.turn === 'w';
    let bestMove = moves[0];
    let bestScore = maximizing ? -Infinity : Infinity;
    for (const m of moves) {
      const score = minimax(makeMove(state, m), depth - 1, -Infinity, Infinity, !maximizing);
      if (maximizing ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
    return bestMove;
  }

  function materialBalance(s) {
    let score = 0;
    const vals = { p:1, n:3, b:3, r:5, q:9, k:0 };
    for (let r=0;r<8;r++) for (let c=0;c<8;c++) {
      const p = s.board[r][c];
      if (!p) continue;
      const v = vals[typeOf(p)] || 0;
      score += colorOf(p) === 'w' ? v : -v;
    }
    return score;
  }

  function onSquareClick(r,c) {
    if (suppressClick) { suppressClick = false; return; }
    if (state.gameOver) return;
    if (isAiTurn()) return;
    if (pendingPromotion) return;

    const piece = state.board[r][c];
    // if clicking a legal destination
    if (selected) {
      const move = legalForSelected.find(m => m.to.r === r && m.to.c === c);
      if (move) {
        if (move.promotion) {
          pendingPromotion = move;
          openPromoModal();
          return;
        }
        playMove(move);
        return;
      }
    }
    // select
    if (piece && colorOf(piece) === state.turn) {
      selected = {r,c};
      legalForSelected = legalMovesForSquare(state, r, c);
    } else {
      selected = null;
      legalForSelected = [];
    }
    render();
  }

  function playMove(move) {
    hintMove = null;
    historyStack.push(cloneState(state));
    const wasCapture = !!(move.capture || move.enPassant);
    state = makeMove(state, move);
    const status = gameStatus(state);
    if (status.type === 'checkmate' || status.type === 'stalemate') state.gameOver = status;
    selected = null;
    legalForSelected = [];
    animateTo = { r: move.to.r, c: move.to.c };
    animateCapture = wasCapture;
    if (state.gameOver) playSound('gameover');
    else if (status.type === 'check') playSound('check');
    else playSound(wasCapture ? 'capture' : 'move');
    render();
    maybeAiMove();
  }

  function maybeAiMove() {
    if (state.gameOver) return;
    if (!isAiTurn()) return;
    statusEl.textContent = 'Computer is thinkingΓÇª';
    setTimeout(() => {
      const move = pickAiMove(state);
      if (!move) return;
      hintMove = null;
      historyStack.push(cloneState(state));
      state = makeMove(state, move);
      const status = gameStatus(state);
      if (status.type === 'checkmate' || status.type === 'stalemate') state.gameOver = status;
      selected = null;
      legalForSelected = [];
      animateTo = { r: move.to.r, c: move.to.c };
      animateCapture = !!(move.capture || move.enPassant);
      const wasCapture = !!(move.capture || move.enPassant);
      if (state.gameOver) playSound('gameover');
      else if (status.type === 'check') playSound('check');
      else playSound(wasCapture ? 'capture' : 'move');
      render();
    }, 320);
  }

  const promoModal = document.getElementById('promoModal');
  function openPromoModal() { promoModal.classList.add('show'); promoModal.setAttribute('aria-hidden', 'false'); }
  function closePromoModal() { promoModal.classList.remove('show'); promoModal.setAttribute('aria-hidden', 'true'); }
  promoModal.querySelectorAll('[data-piece]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!pendingPromotion) return;
      const piece = btn.getAttribute('data-piece') || 'q';
      const move = { ...pendingPromotion, promotion: piece };
      pendingPromotion = null;
      closePromoModal();
      playMove(move);
    });
  });
  promoModal.addEventListener('click', (e) => {
    if (e.target === promoModal) { pendingPromotion = null; closePromoModal(); selected = null; legalForSelected = []; render(); }
  });

  function resetGame() {
    hintMove = null;
    state = createInitialState();
    selected = null;
    legalForSelected = [];
    historyStack = [];
    pendingPromotion = null;
    closePromoModal();
    render();
    // if mode is ai-black, computer (white) should move first
    maybeAiMove();
  }

  document.getElementById('resetBtn').addEventListener('click', resetGame);
  document.getElementById('flipBtn').addEventListener('click', () => { flipped = !flipped; render(); });
  document.getElementById('hintBtn').addEventListener('click', () => {
    if (state.gameOver || isAiTurn() || pendingPromotion) return;
    hintMove = suggestMove();
    if (!hintMove) { statusEl.textContent = 'No hint available.'; return; }
    render();
  });
  document.getElementById('undoBtn').addEventListener('click', () => {
    if (historyStack.length === 0) return;
    // If playing vs AI, undo two plies when possible so it's the human's turn again
    if (modeSelect.value !== 'local' && historyStack.length >= 2) {
      state = historyStack[historyStack.length - 2];
      historyStack.splice(historyStack.length - 2, 2);
    } else {
      state = historyStack.pop();
    }
    selected = null;
    legalForSelected = [];
    animateTo = null;
    hintMove = null;
    render();
  });
  document.getElementById('copyFenBtn').addEventListener('click', async () => {
    const fen = toFEN(state);
    try { await navigator.clipboard.writeText(fen); statusEl.textContent = 'FEN copied.'; setTimeout(render, 1000); }
    catch { window.prompt('Copy FEN:', fen); }
  });

  document.getElementById('copyPgnBtn').addEventListener('click', async () => {
    const pgn = toPGN(state);
    try { await navigator.clipboard.writeText(pgn); statusEl.textContent = 'PGN copied.'; setTimeout(render, 1000); }
    catch { window.prompt('Copy PGN:', pgn); }
  });

  document.getElementById('fenInput').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const fen = e.currentTarget.value.trim();
    if (!fen) return;
    const loaded = loadFEN(fen);
    if (!loaded) { statusEl.textContent = 'Invalid FEN.'; return; }
    state = loaded;
    selected = null; legalForSelected = []; historyStack = []; pendingPromotion = null; hintMove = null; animateTo = null; animateCapture = false;
    render();
    maybeAiMove();
  });

  // --- Cinematic scene ---
  const cinematicBtn = document.getElementById('cinematicBtn');
  const cinematicOverlay = document.getElementById('cinematicOverlay');
  const cinematicBoard = document.getElementById('cinematicBoard');
  const cinematicReplay = document.getElementById('cinematicReplay');
  const cinematicClose = document.getElementById('cinematicClose');
  let cinematicTimers = [];

  function clearCinematicTimers() { cinematicTimers.forEach(clearTimeout); cinematicTimers = []; }
  function cLater(fn, ms) { cinematicTimers.push(setTimeout(fn, ms)); }

  function renderCinematicBoard(position) {
    cinematicBoard.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        sq.className = 'csq ' + ((r+c)%2===0 ? 'l' : 'd');
        sq.dataset.r = String(r); sq.dataset.c = String(c);
        const p = position[r][c];
        if (p) {
          const img = document.createElement('img');
          img.src = PIECES[p]; img.alt = p; img.draggable = false;
          sq.appendChild(img);
        }
        cinematicBoard.appendChild(sq);
      }
    }
  }

  function getCinematicSq(r,c){ return cinematicBoard.querySelector(`.csq[data-r="${r}"][data-c="${c}"]`); }

  function animateCinematicMove(from, to) {
    const fromSq = getCinematicSq(from.r, from.c);
    const toSq = getCinematicSq(to.r, to.c);
    if (!fromSq || !toSq) return;
    const img = fromSq.querySelector('img');
    if (!img) return;
    const fromRect = fromSq.getBoundingClientRect();
    const toRect = toSq.getBoundingClientRect();
    const mx = ((toRect.left - fromRect.left) / fromRect.width) * 100;
    const my = ((toRect.top - fromRect.top) / fromRect.height) * 100;
    img.style.setProperty('--mx', mx + '%');
    img.style.setProperty('--my', my + '%');
    img.classList.add('cpiece-move');
    fromSq.classList.add('glow');
    cLater(() => {
      // place a clean piece on the target first, then remove the animated original
      toSq.innerHTML = '';
      const landed = document.createElement('img');
      landed.src = img.src;
      landed.alt = img.alt;
      landed.draggable = false;
      toSq.appendChild(landed);
      img.remove();
      toSq.classList.add('glow');
    }, 700);
  }

  function playCinematic() {
    clearCinematicTimers();
    const pos = createInitialState().board.map(row => row.slice());
    renderCinematicBoard(pos);
    // stagger piece entrance
    cinematicBoard.querySelectorAll('img').forEach((img, i) => {
      img.classList.add('cpiece-enter');
      img.style.animationDelay = (i * 18) + 'ms';
    });

    const moves = [
      {from:{r:6,c:4}, to:{r:4,c:4}}, // e4
      {from:{r:1,c:4}, to:{r:3,c:4}}, // e5
      {from:{r:7,c:6}, to:{r:5,c:5}}, // Nf3
      {from:{r:0,c:1}, to:{r:2,c:2}}, // Nc6
      {from:{r:7,c:5}, to:{r:4,c:2}}, // Bc4
    ];

    let delay = 1400;
    moves.forEach((m) => {
      cLater(() => {
        // clear glows
        cinematicBoard.querySelectorAll('.glow').forEach(el => el.classList.remove('glow'));
        animateCinematicMove(m.from, m.to);
        // update position model
        pos[m.to.r][m.to.c] = pos[m.from.r][m.from.c];
        pos[m.from.r][m.from.c] = null;
        playSound('move');
      }, delay);
      delay += 1100;
    });

    cLater(() => {
      cinematicBoard.querySelectorAll('.glow').forEach(el => el.classList.remove('glow'));
      playSound('check');
    }, delay + 200);
  }

  let pendingAiAfterCinematic = false;
  function openCinematic() {
    cinematicOverlay.classList.add('show');
    cinematicOverlay.setAttribute('aria-hidden', 'false');
    playCinematic();
  }
  function closeCinematic() {
    cinematicOverlay.classList.remove('show');
    cinematicOverlay.setAttribute('aria-hidden', 'true');
    clearCinematicTimers();
    if (pendingAiAfterCinematic) {
      pendingAiAfterCinematic = false;
      maybeAiMove();
    }
  }

  cinematicBtn.addEventListener('click', openCinematic);
  cinematicReplay.addEventListener('click', playCinematic);
  cinematicClose.addEventListener('click', closeCinematic);
  cinematicOverlay.addEventListener('click', (e) => { if (e.target === cinematicOverlay) closeCinematic(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCinematic(); });
  themeSelect.addEventListener('change', applyTheme);

  function toPGN(s) {
    let out = [];
    for (let i = 0; i < s.moves.length; i += 2) {
      const n = Math.floor(i/2) + 1;
      const w = s.moves[i] || '';
      const b = s.moves[i+1] || '';
      out.push(b ? `${n}. ${w} ${b}` : `${n}. ${w}`);
    }
    const status = gameStatus(s);
    if (status.type === 'checkmate') out.push(status.winner === 'w' ? '1-0' : '0-1');
    else if (status.type === 'stalemate') out.push('1/2-1/2');
    return out.join(' ');
  }

  function loadFEN(fen) {
    try {
      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');
      if (rows.length !== 8) return null;
      const board = rows.map((row) => {
        const out = [];
        for (const ch of row) {
          if (/\d/.test(ch)) { for (let i=0;i<Number(ch);i++) out.push(null); }
          else {
            const color = ch === ch.toUpperCase() ? 'w' : 'b';
            const type = ch.toLowerCase();
            const map = {k:'K',q:'Q',r:'R',b:'B',n:'N',p:'P'};
            if (!map[type]) return null;
            out.push(color + map[type]);
          }
        }
        return out.length === 8 ? out : null;
      });
      if (board.some(r => !r)) return null;
      const turn = parts[1] === 'b' ? 'b' : 'w';
      const cast = parts[2] || '-';
      const ep = parts[3] && parts[3] !== '-' ? parts[3] : null;
      const half = Number(parts[4] || 0);
      const full = Number(parts[5] || 1);
      let enPassant = null;
      if (ep && /^[a-h][36]$/.test(ep)) {
        const c = 'abcdefgh'.indexOf(ep[0]);
        const r = 8 - Number(ep[1]);
        enPassant = {r,c};
      }
      return {
        board,
        turn,
        castling: { wK: cast.includes('K'), wQ: cast.includes('Q'), bK: cast.includes('k'), bQ: cast.includes('q') },
        enPassant,
        halfmove: Number.isFinite(half) ? half : 0,
        fullmove: Number.isFinite(full) ? full : 1,
        moves: [],
        capturedByWhite: [],
        capturedByBlack: [],
        lastMove: null,
        gameOver: null,
      };
    } catch { return null; }
  }

  function toFEN(s) {
    let rows = [];
    for (let r=0;r<8;r++) {
      let empty = 0; let row = '';
      for (let c=0;c<8;c++) {
        const p = s.board[r][c];
        if (!p) { empty++; continue; }
        if (empty) { row += String(empty); empty = 0; }
        const map = {k:'k',q:'q',r:'r',b:'b',n:'n',p:'p'};
        const ch = map[typeOf(p)];
        row += colorOf(p) === 'w' ? ch.toUpperCase() : ch;
      }
      if (empty) row += String(empty);
      rows.push(row);
    }
    let cast = '';
    if (s.castling.wK) cast += 'K';
    if (s.castling.wQ) cast += 'Q';
    if (s.castling.bK) cast += 'k';
    if (s.castling.bQ) cast += 'q';
    if (!cast) cast = '-';
    const ep = s.enPassant ? squareName(s.enPassant.r, s.enPassant.c) : '-';
    return `${rows.join('/')} ${s.turn} ${cast} ${ep} ${s.halfmove} ${s.fullmove}`;
  }

  loadGame();
  applyTheme();
  render();
  // Play cinematic on every site load.
  pendingAiAfterCinematic = isAiTurn() && !state.gameOver;
  openCinematic();
})();
