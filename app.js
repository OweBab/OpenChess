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

  // Feature refs/state
  const variantSelect = document.getElementById('variantSelect');
  const timeControlSelect = document.getElementById('timeControlSelect');
  const customTimeWrap = document.getElementById('customTimeWrap');
  const customMinutes = document.getElementById('customMinutes');
  const customIncrement = document.getElementById('customIncrement');
  const applyTimeBtn = document.getElementById('applyTimeBtn');
  const pauseClockBtn = document.getElementById('pauseClockBtn');
  const whiteClockEl = document.getElementById('whiteClock');
  const blackClockEl = document.getElementById('blackClock');
  const whiteClockWrap = document.getElementById('whiteClockWrap');
  const blackClockWrap = document.getElementById('blackClockWrap');
  const clockStatusEl = document.getElementById('clockStatus');
  const layoutSelect = document.getElementById('layoutSelect');
  const pieceSetSelect = document.getElementById('pieceSetSelect');
  const blindfoldToggle = document.getElementById('blindfoldToggle');
  const coordsToggle = document.getElementById('coordsToggle');
  const customBoardWrap = document.getElementById('customBoardWrap');
  const lightColorInput = document.getElementById('lightColor');
  const darkColorInput = document.getElementById('darkColor');
  const cinematicSceneSelect = document.getElementById('cinematicSceneSelect');
  const evalFill = document.getElementById('evalFill');
  const evalScoreEl = document.getElementById('evalScore');
  const bestMoveText = document.getElementById('bestMoveText');
  const openingNameEl = document.getElementById('openingName');
  const engineStatusEl = document.getElementById('engineStatus');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const toggleAnalysisBoardBtn = document.getElementById('toggleAnalysisBoardBtn');
  const postGameBtn = document.getElementById('postGameBtn');
  const postGameReport = document.getElementById('postGameReport');
  const autoAnalyzeToggle = document.getElementById('autoAnalyzeToggle');
  const clearArrowsBtn = document.getElementById('clearArrowsBtn');
  const copyPgnAnnotatedBtn = document.getElementById('copyPgnAnnotatedBtn');
  const positionNotesEl = document.getElementById('positionNotes');
  const arrowLayer = document.getElementById('arrowLayer');
  const appRoot = document.getElementById('appRoot');
  const loadPuzzleBtn = document.getElementById('loadPuzzleBtn');
  const puzzleHintBtn = document.getElementById('puzzleHintBtn');
  const resetPuzzleBtn = document.getElementById('resetPuzzleBtn');
  const puzzleMeta = document.getElementById('puzzleMeta');
  const puzzlePrompt = document.getElementById('puzzlePrompt');
  const puzzleStatus = document.getElementById('puzzleStatus');
  const lessonSelect = document.getElementById('lessonSelect');
  const lessonText = document.getElementById('lessonText');
  const loadLessonBtn = document.getElementById('loadLessonBtn');
  const lessonHintBtn = document.getElementById('lessonHintBtn');
  const statsGrid = document.getElementById('statsGrid');
  const ratingText = document.getElementById('ratingText');
  const resetStatsBtn = document.getElementById('resetStatsBtn');
  const saveGameName = document.getElementById('saveGameName');
  const saveGameBtn = document.getElementById('saveGameBtn');
  const exportLibraryBtn = document.getElementById('exportLibraryBtn');
  const savedGamesSelect = document.getElementById('savedGamesSelect');
  const loadSavedGameBtn = document.getElementById('loadSavedGameBtn');
  const deleteSavedGameBtn = document.getElementById('deleteSavedGameBtn');
  const editorPiecesEl = document.getElementById('editorPieces');
  const editorTurnSelect = document.getElementById('editorTurnSelect');
  const enterEditorBtn = document.getElementById('enterEditorBtn');
  const applyEditorBtn = document.getElementById('applyEditorBtn');
  const clearBoardBtn = document.getElementById('clearBoardBtn');
  const editorStatus = document.getElementById('editorStatus');

  let gameVariant = 'standard';
  let pieceSet = 'cburnett';
  let boardThemePref = 'wood';
  let showCoords = true;
  let blindfold = false;
  let autoAnalyze = false;
  let analysisMode = false;
  let editorMode = false;
  let editorPiece = 'wP';
  let whiteTimeMs = 600000;
  let blackTimeMs = 600000;
  let baseTimeMs = 600000;
  let incrementMs = 5000;
  let clockEnabled = true;
  let clockRunning = false;
  let clockPaused = false;
  let clockLastTs = null;
  let clockInterval = null;
  let currentPuzzle = null;
  let puzzleSolved = false;
  let puzzleMoveIndex = 0;
  let userHighlights = new Set();
  let userArrows = [];
  let arrowDrag = null;
  let engineName = 'Built-in JS engine';
  let stockfish = null;
  let stockfishReady = false;
  let stockfishSearching = false;
  let latestBest = null;
  let latestEval = null;
  let savedGames = [];
  let stats = loadStats();
  let localRating = 1200;
  let puzzleState = loadPuzzleState();
  let positionNotes = loadNotes();
  let startupScenePref = 'random';

  function loadStats(){ try { return JSON.parse(localStorage.getItem('openchess-stats')||'null') || {wins:0,losses:0,draws:0,games:0,totalMoves:0,openings:{},ratingHistory:[1200]}; } catch { return {wins:0,losses:0,draws:0,games:0,totalMoves:0,openings:{},ratingHistory:[1200]}; } }
  function saveStats(){ try { localStorage.setItem('openchess-stats', JSON.stringify(stats)); } catch {} }
  function loadPuzzleState(){ try { return JSON.parse(localStorage.getItem('openchess-puzzle')||'null') || {streak:0,lastDay:null,solvedDay:null}; } catch { return {streak:0,lastDay:null,solvedDay:null}; } }
  function savePuzzleState(){ try { localStorage.setItem('openchess-puzzle', JSON.stringify(puzzleState)); } catch {} }
  function loadNotes(){ try { return JSON.parse(localStorage.getItem('openchess-notes')||'null') || {}; } catch { return {}; } }
  function saveNotes(){ try { localStorage.setItem('openchess-notes', JSON.stringify(positionNotes)); } catch {} }
  function loadLibrary(){ try { return JSON.parse(localStorage.getItem('openchess-library')||'null') || []; } catch { return []; } }
  function saveLibrary(){ try { localStorage.setItem('openchess-library', JSON.stringify(savedGames)); } catch {} }
  function loadRating(){ try { return Number(localStorage.getItem('openchess-rating')||'1200') || 1200; } catch { return 1200; } }
  function saveRating(){ try { localStorage.setItem('openchess-rating', String(localRating)); } catch {} }
  function sqName(r,c){ return 'abcdefgh'[c] + (8-r); }
  function nameToSq(name){ if(!name||name.length<2) return null; const c='abcdefgh'.indexOf(name[0].toLowerCase()); const r=8-Number(name[1]); if(c<0||r<0||r>7) return null; return {r,c}; }
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function fmtClock(ms){ ms=Math.max(0,ms|0); const total=Math.ceil(ms/1000); const m=Math.floor(total/60); const s=total%60; if (m>=60){ const h=Math.floor(m/60); const mm=m%60; return h+':'+String(mm).padStart(2,'0')+':'+String(s).padStart(2,'0'); } return m+':'+String(s).padStart(2,'0'); }
  function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }

  // Chess960
  function makeChess960BackRank(){
    for(let tries=0; tries<500; tries++){
      const a=Array(8).fill(null);
      const dark=[0,2,4,6], light=[1,3,5,7];
      a[dark[Math.floor(Math.random()*4)]]='B';
      const freeLight=light.filter(i=>!a[i]);
      a[freeLight[Math.floor(Math.random()*freeLight.length)]]='B';
      const empty=()=>a.map((v,i)=>v?null:i).filter(v=>v!==null);
      let e=empty(); a[e[Math.floor(Math.random()*e.length)]]='Q';
      e=empty(); a[e[Math.floor(Math.random()*e.length)]]='N';
      e=empty(); a[e[Math.floor(Math.random()*e.length)]]='N';
      e=empty(); a[e[0]]='R'; a[e[1]]='K'; a[e[2]]='R';
      const k=a.indexOf('K'), rs=a.map((v,i)=>v==='R'?i:-1).filter(i=>i>=0);
      if(rs[0]<k && k<rs[1]) return a;
    }
    return ['R','N','B','Q','K','B','N','R'];
  }
  function createInitialStateForVariant(variant){
    let board;
    let castling = { wK:true,wQ:true,bK:true,bQ:true };
    let chess960=null;
    if (variant==='chess960') {
      const back = makeChess960BackRank();
      board = [back.map(p=>'b'+p), Array(8).fill('bP'), Array(8).fill(null),Array(8).fill(null),Array(8).fill(null),Array(8).fill(null), Array(8).fill('wP'), back.map(p=>'w'+p)];
      const wk = back.indexOf('K'), wR = back.map((p,i)=>p==='R'?i:-1).filter(i=>i>=0);
      chess960 = { back, wk, wRooks:wR.slice(), bRooks:wR.slice() };
      castling = { wK:wR.some(i=>i>wk), wQ:wR.some(i=>i<wk), bK:wR.some(i=>i>wk), bQ:wR.some(i=>i<wk) };
    } else {
      board = [
        ['bR','bN','bB','bQ','bK','bB','bN','bR'],
        Array(8).fill('bP'), Array(8).fill(null), Array(8).fill(null),
        Array(8).fill(null), Array(8).fill(null), Array(8).fill('wP'),
        ['wR','wN','wB','wQ','wK','wB','wN','wR'],
      ];
    }
    return { board, turn:'w', castling, enPassant:null, halfmove:0, fullmove:1, moves:[], capturedByWhite:[], capturedByBlack:[], lastMove:null, gameOver:null, variant:variant||'standard', chess960, checks:{w:0,b:0} };
  }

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


  // ===== 20-feature extension =====
  function stopClock(){ if(clockInterval){ clearInterval(clockInterval); clockInterval=null; } clockRunning=false; clockLastTs=null; }
  function resetClock(){
    const val = timeControlSelect ? timeControlSelect.value : 'none';
    if (val === 'none') { clockEnabled=false; whiteTimeMs=600000; blackTimeMs=600000; baseTimeMs=600000; incrementMs=0; }
    else if (val === 'custom') { baseTimeMs = Math.max(1, Number(customMinutes?.value||10))*60000; incrementMs=Math.max(0,Number(customIncrement?.value||0))*1000; whiteTimeMs=baseTimeMs; blackTimeMs=baseTimeMs; clockEnabled=true; }
    else { const parts=val.split('|').map(Number); baseTimeMs=(parts[0]||600)*1000; incrementMs=(parts[1]||0)*1000; whiteTimeMs=baseTimeMs; blackTimeMs=baseTimeMs; clockEnabled=true; }
    clockPaused=false; stopClock(); updateClockUI();
  }
  function startClock(){ if(!clockEnabled||state.gameOver||clockPaused||clockRunning) return; clockRunning=true; clockLastTs=performance.now(); clockInterval=setInterval(tickClock,250); updateClockUI(); }
  function pauseClockToggle(){ if(!clockEnabled){ if(clockStatusEl) clockStatusEl.textContent='Enable a time control first.'; return; } if(clockPaused){ clockPaused=false; startClock(); } else { clockPaused=true; stopClock(); clockPaused=true; updateClockUI(); } }
  function tickClock(){ if(!clockRunning||clockPaused||!clockEnabled||state.gameOver) return; const now=performance.now(); const dt=now-(clockLastTs||now); clockLastTs=now; if(state.turn==='w') whiteTimeMs-=dt; else blackTimeMs-=dt; if(whiteTimeMs<=0){ whiteTimeMs=0; stopClock(); state.gameOver={type:'checkmate',winner:'b',reason:'Time out'}; recordGameResult(state.gameOver); render(); }
    else if(blackTimeMs<=0){ blackTimeMs=0; stopClock(); state.gameOver={type:'checkmate',winner:'w',reason:'Time out'}; recordGameResult(state.gameOver); render(); }
    updateClockUI(); }
  function updateClockUI(){ if(!whiteClockEl||!blackClockEl) return; whiteClockEl.textContent=fmtClock(whiteTimeMs); blackClockEl.textContent=fmtClock(blackTimeMs); whiteClockWrap?.classList.toggle('active',clockEnabled && state.turn==='w' && !state.gameOver); blackClockWrap?.classList.toggle('active',clockEnabled && state.turn==='b' && !state.gameOver); whiteClockWrap?.classList.toggle('low',clockEnabled && whiteTimeMs>0 && whiteTimeMs<=20000); blackClockWrap?.classList.toggle('low',clockEnabled && blackTimeMs>0 && blackTimeMs<=20000); if(clockStatusEl) clockStatusEl.textContent = !clockEnabled ? 'Clock off.' : clockPaused ? 'Clock paused.' : (clockRunning ? 'Clock running.' : 'Clock ready. Starts on a move.'); }

  // override createInitialState for variants
  const _createInitialStateOrig = createInitialState;
  createInitialState = function(){
    const v = (variantSelect && variantSelect.value) || gameVariant || 'standard';
    gameVariant = v;
    if (v === 'chess960') return createInitialStateForVariant('chess960');
    const base = createInitialStateForVariant('standard');
    base.variant = v;
    base.checks = {w:0,b:0};
    return base;
  };

  // variant status overlay
  const _gameStatusOrig = gameStatus;
  gameStatus = function(s){
    if (s.variant === 'atomic') {
      const wk=findKing(s.board,'w'), bk=findKing(s.board,'b');
      if(!wk && !bk) return {type:'checkmate', winner: other(s.turn), reason:'King destroyed'};
      if(!wk) return {type:'checkmate', winner:'b', reason:'King destroyed'};
      if(!bk) return {type:'checkmate', winner:'w', reason:'King destroyed'};
    }
    if (s.variant === 'koth') {
      const wk=findKing(s.board,'w'), bk=findKing(s.board,'b');
      const center=(p)=>p && p.r>=3&&p.r<=4&&p.c>=3&&p.c<=4;
      if(wk&&center(wk)) return {type:'checkmate',winner:'w',reason:'King of the Hill'};
      if(bk&&center(bk)) return {type:'checkmate',winner:'b',reason:'King of the Hill'};
    }
    if (s.variant === 'threecheck') {
      if ((s.checks?.w||0) >= 3) return {type:'checkmate', winner:'w', reason:'Three checks'};
      if ((s.checks?.b||0) >= 3) return {type:'checkmate', winner:'b', reason:'Three checks'};
    }
    return _gameStatusOrig(s);
  };

  function recordMoveStatsAndClock(mover){
    if (clockEnabled && clockRunning && !clockPaused) { if (mover==='w') whiteTimeMs += incrementMs; else blackTimeMs += incrementMs; }
  }

  function recordGameResult(status){
    if (!status || state._resultRecorded) return;
    if (!(status.type==='checkmate' || status.type==='stalemate')) return;
    state._resultRecorded = true;
    stats.games=(stats.games||0)+1; stats.totalMoves=(stats.totalMoves||0)+state.moves.length;
    const opening=detectOpening(state.moves); stats.openings=stats.openings||{}; stats.openings[opening]=(stats.openings[opening]||0)+1;
    if (status.type==='stalemate') { stats.draws=(stats.draws||0)+1; }
    else {
      const humanPlaysWhite = modeSelect.value !== 'ai-black';
      const humanPlaysBlack = modeSelect.value !== 'ai-white';
      const vsAI = modeSelect.value !== 'local';
      let humanWon = false; let humanLost=false;
      if (vsAI) {
        humanWon = (status.winner==='w' && humanPlaysWhite) || (status.winner==='b' && humanPlaysBlack);
        humanLost = !humanWon;
      } else {
        // local: count white win as win, black as loss for simple local tracker
        humanWon = status.winner==='w'; humanLost = status.winner==='b';
      }
      if (humanWon){ stats.wins=(stats.wins||0)+1; localRating += 12; }
      else if (humanLost){ stats.losses=(stats.losses||0)+1; localRating = Math.max(100, localRating-10); }
      else { stats.draws=(stats.draws||0)+1; }
    }
    stats.ratingHistory = stats.ratingHistory || [1200]; stats.ratingHistory.push(localRating); if(stats.ratingHistory.length>120) stats.ratingHistory.shift();
    saveStats(); saveRating(); renderStats();
  }

  function detectOpening(moves){
    const book=[['Starting Position',[]],["King's Pawn",['e4']],["Queen's Pawn",['d4']],['English Opening',['c4']],['Reti Opening',['Nf3']],['Sicilian Defense',['e4','c5']],['French Defense',['e4','e6']],['Caro-Kann Defense',['e4','c6']],['Scandinavian Defense',['e4','d5']],['Italian Game',['e4','e5','Nf3','Nc6','Bc4']],['Ruy Lopez',['e4','e5','Nf3','Nc6','Bb5']],["Queen's Gambit",['d4','d5','c4']],["Queen's Gambit Accepted",['d4','d5','c4','dxc4']],["King's Indian Defense",['d4','Nf6','c4','g6']],['London System',['d4','d5','Bf4']],["King's Gambit",['e4','e5','f4']]];
    let best='Starting Position'; let bestLen=-1;
    for(const [name,seq] of book){ if(seq.length<=moves.length && seq.every((m,i)=>moves[i]===m) && seq.length>bestLen){ best=name; bestLen=seq.length; } }
    return best;
  }
  function evaluatePositionSimple(s){
    const moves=allLegalMoves(s,s.turn); if(moves.length===0){ if(inCheck(s.board,s.turn)) return {score:s.turn==='w'?-999:999,best:null}; return {score:0,best:null}; }
    let best=null; let bestScore = s.turn==='w' ? -Infinity : Infinity;
    for(const m of moves){ const sc=minimax(makeMove(s,m),2,-Infinity,Infinity,s.turn!=='w'); if(s.turn==='w'?sc>bestScore:sc<bestScore){ bestScore=sc; best=m; } }
    return {score:bestScore/100,best};
  }
  function moveToText(m){ if(!m) return '—'; const files='abcdefgh'; const piece=typeOf(m.piece)!=='p'?typeOf(m.piece).toUpperCase():''; const cap=m.capture||m.enPassant?'x':'-'; const from=files[m.from.c]+(8-m.from.r); const to=files[m.to.c]+(8-m.to.r); const promo=m.promotion?'='+m.promotion.toUpperCase():''; if(m.castle==='K') return 'O-O'; if(m.castle==='Q') return 'O-O-O'; return piece+from+cap+to+promo; }
  function updateAnalysisPanel(){
    if(openingNameEl) openingNameEl.textContent = 'Opening: ' + detectOpening(state.moves);
    const r=evaluatePositionSimple(state); latestEval=r.score; latestBest=r.best;
    const clamped=Math.max(-10,Math.min(10,r.score)); if(evalFill) evalFill.style.width=(50+clamped*5)+'%';
    if(evalScoreEl) evalScoreEl.textContent=(r.score>0?'+':'')+r.score.toFixed(1);
    if(bestMoveText) bestMoveText.textContent='Best move: ' + (r.best?moveToText(r.best):'—');
    if(engineStatusEl) engineStatusEl.textContent = stockfishReady ? 'Stockfish ready' : 'Built-in engine ready';
    updateNotesField(); renderArrows();
  }
  function maybeAutoAnalyze(){ userArrows=userArrows.filter(a=>!a.auto); if(autoAnalyze && latestBest){ userArrows.push({from:latestBest.from,to:latestBest.to,color:'rgba(47,107,79,0.85)',auto:true}); } renderArrows(); }

  function postGameAnalysis(){
    const lines=[]; lines.push('Post-game analysis'); lines.push('Opening: '+detectOpening(state.moves)); lines.push('Moves: '+state.moves.length);
    let blunders=0,mistakes=0,inaccuracies=0,good=0;
    for(let i=0;i<historyStack.length;i++){
      const before=historyStack[i]; const after=(i+1<historyStack.length)?historyStack[i+1]:state;
      const b=evaluatePositionSimple(before); const a=evaluatePositionSimple(after);
      const moverWasWhite = before.turn==='w'; const delta = moverWasWhite ? (a.score-b.score) : (b.score-a.score);
      const moveMade = state.moves[i] || ('Move '+(i+1));
      let tag=null;
      if(delta<=-2.5){ tag='Blunder'; blunders++; }
      else if(delta<=-1.2){ tag='Mistake'; mistakes++; }
      else if(delta<=-0.6){ tag='Inaccuracy'; inaccuracies++; }
      else if(delta>=0.5){ tag='Good'; good++; }
      if(tag && tag!=='Good') lines.push((i+1)+'. '+moveMade+' — '+tag+' ('+(delta>0?'+':'')+delta.toFixed(2)+')');
      else if(tag==='Good') lines.push((i+1)+'. '+moveMade+' — Good');
    }
    if(lines.length===3) lines.push('No major issues detected by the built-in engine.');
    lines.push(''); lines.push('Summary: '+good+' good, '+inaccuracies+' inaccuracies, '+mistakes+' mistakes, '+blunders+' blunders.');
    if(postGameReport) postGameReport.textContent = lines.join('\n');
  }

  function sqToPct(r,c){ const vr = flipped?7-r:r; const vc = flipped?7-c:c; return {x:(vc+0.5)*12.5, y:(vr+0.5)*12.5}; }
  function boardSquareFromClient(clientX,clientY){ const rect=boardEl.getBoundingClientRect(); const x=clientX-rect.left, y=clientY-rect.top; if(x<0||y<0||x>rect.width||y>rect.height) return null; const vc=Math.floor((x/rect.width)*8); const vr=Math.floor((y/rect.height)*8); const r=flipped?7-vr:vr; const c=flipped?7-vc:vc; if(r<0||r>7||c<0||c>7) return null; return {r,c}; }
  function renderArrows(){ if(!arrowLayer) return; arrowLayer.innerHTML=''; const defs=document.createElementNS('http://www.w3.org/2000/svg','defs'); const marker=document.createElementNS('http://www.w3.org/2000/svg','marker'); marker.setAttribute('id','arrowHead'); marker.setAttribute('markerWidth','4'); marker.setAttribute('markerHeight','4'); marker.setAttribute('refX','2.5'); marker.setAttribute('refY','2'); marker.setAttribute('orient','auto'); const path=document.createElementNS('http://www.w3.org/2000/svg','path'); path.setAttribute('d','M0,0 L4,2 L0,4 Z'); path.setAttribute('fill','context-stroke'); marker.appendChild(path); defs.appendChild(marker); arrowLayer.appendChild(defs); for(const a of userArrows){ const from=sqToPct(a.from.r,a.from.c); const to=sqToPct(a.to.r,a.to.c); const line=document.createElementNS('http://www.w3.org/2000/svg','line'); line.setAttribute('x1',from.x); line.setAttribute('y1',from.y); line.setAttribute('x2',to.x); line.setAttribute('y2',to.y); line.setAttribute('stroke',a.color||'rgba(255,170,0,0.85)'); line.setAttribute('stroke-width','2.2'); line.setAttribute('stroke-linecap','round'); line.setAttribute('marker-end','url(#arrowHead)'); arrowLayer.appendChild(line);} }
  function clearArrows(){ userArrows=[]; renderArrows(); }

  // Notes
  function notesKey(){ return toFEN(state).split(' ').slice(0,4).join(' '); }
  function updateNotesField(){ if(positionNotesEl) positionNotesEl.value = positionNotes[notesKey()] || ''; }
  function saveCurrentNote(){ if(!positionNotesEl) return; positionNotes[notesKey()] = positionNotesEl.value; saveNotes(); }

  // Puzzles / lessons
  const DAILY_PUZZLES = [
    { fen:'6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', prompt:'White to move: deliver mate in 1.', solution:['Re8'], hint:'Use the rook on the back rank.' },
    { fen:'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', prompt:'White to move: find the classic mate.', solution:['Qxf7'], hint:"Scholar's Mate pattern." },
    { fen:'6k1/5ppp/8/8/8/2Q5/5PPP/6K1 w - - 0 1', prompt:'White to move: mate in 1.', solution:['Qc8'], hint:'Back rank.' },
    { fen:'r2qkbnr/ppp2ppp/2np4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 2 5', prompt:'White to move: spot the tactical blow on f7.', solution:['Bxf7'], hint:'f7 is weak.' },
    { fen:'4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', prompt:'White to move: improve your position.', solution:['e4','Kd2','e3','Kf2'], hint:'Push the pawn with king support.' },
  ];
  const LESSONS = {
    mate1:{ title:'Checkmate in 1', fen:'6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', text:'Find a move that checkmates Black immediately.', hint:'Rook to the 8th rank.', answer:['Re8'] },
    fork:{ title:'Tactics: Knight fork', fen:'4k3/8/8/3N4/8/8/8/4K3 w - - 0 1', text:'Knights can attack multiple pieces at once. Practice jumping to active squares.', hint:'Look for squares that attack king and other targets.', answer:['Nc7','Nf6','Nb6'] },
    pin:{ title:'Tactics: Pin', fen:'4k3/4r3/8/8/8/8/4R3/4K3 w - - 0 1', text:'A pin stops a piece from moving because a more valuable piece is behind it.', hint:'Line up your rook with the enemy king and rook.', answer:['Re3','Re4','Re5','Re6'] },
    endgame:{ title:'Endgame: King & pawn', fen:'4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', text:'Use your king to support pawn promotion.', hint:'Advance the pawn or bring the king forward.', answer:['e4','Kd2','Kf2'] },
    opening:{ title:'Opening principles', fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', text:'Control the center, develop pieces, castle early.', hint:'Try e4, d4, Nf3, or c4.', answer:['e4','d4','Nf3','c4'] }
  };
  function puzzleForToday(){ const day=todayKey(); const idx=Math.abs(parseInt(day.replace(/-/g,''),10)) % DAILY_PUZZLES.length; return {...DAILY_PUZZLES[idx], day, idx}; }
  function loadDailyPuzzle(){ const p=puzzleForToday(); currentPuzzle=p; puzzleSolved=false; puzzleMoveIndex=0; const loaded=loadFEN(p.fen); if(loaded){ state=loaded; state.moves=[]; state.capturedByWhite=[]; state.capturedByBlack=[]; historyStack=[]; selected=null; legalForSelected=[]; pendingPromotion=null; userHighlights.clear(); userArrows=[]; } puzzleMeta.textContent='Daily puzzle ('+p.day+') • #'+(p.idx+1); puzzlePrompt.textContent=p.prompt; updatePuzzleStatus(); render(); updateAnalysisPanel(); }
  function checkPuzzleProgress(){ if(!currentPuzzle||puzzleSolved) return; const last=state.moves[state.moves.length-1]; if(!last) return; const sol=currentPuzzle.solution[puzzleMoveIndex]; if(!sol){ puzzleSolved=true; markPuzzleSolved(); return; } const norm=(x)=>String(x).replace(/[+#=QNRB]/g,'').replace(/x/g,''); if(norm(last)===norm(sol) || last.replace(/[+#]/g,'')===sol.replace(/[+#]/g,'')){ puzzleMoveIndex++; if(puzzleMoveIndex>=currentPuzzle.solution.length){ puzzleSolved=true; markPuzzleSolved(); } else { puzzlePrompt.textContent='Correct. Keep going...'; } } else if(currentPuzzle.solution.length>0){ puzzlePrompt.textContent='Not the expected solution. Try again, use hint, or reset.'; } updatePuzzleStatus(); }
  function markPuzzleSolved(){ const day=todayKey(); if(puzzleState.solvedDay!==day){ if(puzzleState.lastDay){ const prev=new Date(puzzleState.lastDay); const cur=new Date(day); const diff=Math.round((cur-prev)/(1000*60*60*24)); puzzleState.streak=(diff===1)?(puzzleState.streak||0)+1:1; } else puzzleState.streak=1; puzzleState.lastDay=day; puzzleState.solvedDay=day; savePuzzleState(); } puzzlePrompt.textContent='Solved! Great job.'; updatePuzzleStatus(); }
  function updatePuzzleStatus(){ if(puzzleStatus) puzzleStatus.textContent='Streak: '+(puzzleState.streak||0) + (puzzleState.solvedDay===todayKey() ? ' • Today solved' : ''); }
  function loadLesson(){ const l=LESSONS[lessonSelect.value]; if(!l) return; const loaded=loadFEN(l.fen); if(loaded){ state=loaded; state.moves=[]; state.capturedByWhite=[]; state.capturedByBlack=[]; historyStack=[]; selected=null; legalForSelected=[]; pendingPromotion=null; userHighlights.clear(); userArrows=[]; } currentPuzzle={solution:l.answer, prompt:l.text}; puzzleSolved=false; puzzleMoveIndex=0; lessonText.textContent=l.text; puzzleMeta.textContent='Lesson: '+l.title; puzzlePrompt.textContent=l.text; render(); updateAnalysisPanel(); }

  // Stats
  function renderStats(){ if(!statsGrid) return; const total=stats.games||0,wins=stats.wins||0,losses=stats.losses||0,draws=stats.draws||0; const pct=total?Math.round((wins/total)*100):0; const avg=total?( (stats.totalMoves||0)/total).toFixed(1):'0.0'; const fav=Object.entries(stats.openings||{}).sort((a,b)=>b[1]-a[1])[0]; statsGrid.innerHTML=''; [['Games',total],['Wins',wins],['Losses',losses],['Draws',draws],['Win %',pct+'%'],['Avg moves',avg]].forEach(([l,v])=>{ const d=document.createElement('div'); d.className='stat'; d.innerHTML='<span class="stat-label">'+l+'</span><span class="stat-value">'+v+'</span>'; statsGrid.appendChild(d); }); if(ratingText) ratingText.textContent='Local rating: '+localRating + (fav ? ' • Favorite opening: '+fav[0] : ''); }

  // Library
  function refreshLibrary(){ savedGames=loadLibrary(); if(!savedGamesSelect) return; savedGamesSelect.innerHTML='<option value="">— Saved games —</option>'; savedGames.forEach((g,i)=>{ const o=document.createElement('option'); o.value=String(i); o.textContent=(g.name||('Game '+(i+1)))+' ('+(g.date||'')+')'; savedGamesSelect.appendChild(o); }); }
  function saveCurrentGame(){ const name=(saveGameName?.value||'').trim()||('Game '+new Date().toLocaleString()); savedGames=loadLibrary(); savedGames.unshift({name,date:new Date().toLocaleDateString(),fen:toFEN(state),pgn:toPGN(state),moves:(state.moves||[]).slice(),variant:state.variant||'standard'}); savedGames=savedGames.slice(0,40); saveLibrary(); refreshLibrary(); if(saveGameName) saveGameName.value=''; }
  function loadSavedGame(){ savedGames=loadLibrary(); const idx=Number(savedGamesSelect?.value); const g=savedGames[idx]; if(!g) return; if(g.fen){ const loaded=loadFEN(g.fen); if(loaded){ state=loaded; state.moves=g.moves||[]; state.variant=g.variant||state.variant||'standard'; historyStack=[]; selected=null; legalForSelected=[]; pendingPromotion=null; userHighlights.clear(); userArrows=[]; render(); updateAnalysisPanel(); } } }
  function deleteSavedGame(){ savedGames=loadLibrary(); const idx=Number(savedGamesSelect?.value); if(Number.isNaN(idx)||!savedGames[idx]) return; savedGames.splice(idx,1); saveLibrary(); refreshLibrary(); }
  function exportLibrary(){ savedGames=loadLibrary(); const blob=new Blob([JSON.stringify(savedGames,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='openchess-library.json'; a.click(); URL.revokeObjectURL(url); }

  // Editor
  function setEditorMode(on){ editorMode=!!on; if(editorStatus) editorStatus.textContent = editorMode ? 'Editor ON: select a piece then click squares to place/erase.' : 'Editor off.'; render(); }
  function applyEditorPosition(){ state.turn = editorTurnSelect?.value==='b'?'b':'w'; state.gameOver=null; state.moves=[]; state.capturedByWhite=[]; state.capturedByBlack=[]; historyStack=[]; selected=null; legalForSelected=[]; pendingPromotion=null; state.checks={w:0,b:0}; const has=(p,r,c)=>state.board[r]&&state.board[r][c]===p; state.castling={ wK:has('wK',7,4)&&has('wR',7,7), wQ:has('wK',7,4)&&has('wR',7,0), bK:has('bK',0,4)&&has('bR',0,7), bQ:has('bK',0,4)&&has('bR',0,0) }; editorMode=false; if(editorStatus) editorStatus.textContent='Position applied.'; render(); updateAnalysisPanel(); }
  function clearBoardForEditor(){ for(let r=0;r<8;r++) for(let c=0;c<8;c++) state.board[r][c]=null; state.castling={wK:false,wQ:false,bK:false,bQ:false}; state.enPassant=null; render(); }

  function pieceNode(piece, r, c){
    if (pieceSet === 'unicode') { const map={wK:'♔',wQ:'♕',wR:'♖',wB:'♗',wN:'♘',wP:'♙',bK:'♚',bQ:'♛',bR:'♜',bB:'♝',bN:'♞',bP:'♟'}; const span=document.createElement('span'); span.className='piece glyph-piece'+(animateTo&&animateTo.r===r&&animateTo.c===c?' just-moved':''); span.textContent=map[piece]||''; return span; }
    if (pieceSet === 'alpha') { const span=document.createElement('span'); span.className='piece alpha-piece '+(colorOf(piece)==='b'?'black':'white')+(animateTo&&animateTo.r===r&&animateTo.c===c?' just-moved':''); span.textContent=typeOf(piece).toUpperCase(); return span; }
    const img=document.createElement('img'); img.className='piece'+(animateTo&&animateTo.r===r&&animateTo.c===c?' just-moved':''); img.src=PIECES[piece]; img.alt=piece; img.draggable=false; return img;
  }

  function applyThemeChoice(){
    const val = themeSelect ? themeSelect.value : 'wood';
    boardThemePref = val;
    boardEl.classList.remove('theme-wood','theme-classic','theme-green','theme-slate','theme-blue','theme-rose','theme-custom');
    boardEl.classList.add('theme-' + val);
    if (customBoardWrap) customBoardWrap.style.display = val === 'custom' ? 'flex' : 'none';
    if (val === 'custom') {
      boardEl.style.setProperty('--light-square', lightColorInput?.value || '#f0dcc4');
      boardEl.style.setProperty('--dark-square', darkColorInput?.value || '#b58863');
    } else {
      boardEl.style.removeProperty('--light-square');
      boardEl.style.removeProperty('--dark-square');
    }
  }
  function applyLayout(){
    const v = layoutSelect?.value || 'classic';
    appRoot.classList.remove('layout-classic','layout-minimal','layout-tournament','layout-analysis');
    appRoot.classList.add('layout-'+v);
  }
  function applyBlindfold(){ boardEl.classList.toggle('blindfold', !!blindfold); }
  function applyCoords(){ boardEl.classList.toggle('coords-off', !showCoords); }

  // Stockfish (best-effort WASM/worker from CDN)
  async function initStockfish(){
    if (stockfish || stockfishReady) return;
    try {
      engineStatusEl.textContent = 'Loading Stockfish...';
      const worker = new Worker('https://cdn.jsdelivr.net/npm/stockfish@16.0.0/src/stockfish-nnue-16-single.js');
      stockfish = worker;
      worker.onmessage = (e) => {
        const line = String(e.data||'');
        if (line.includes('uciok')) { worker.postMessage('isready'); }
        if (line.includes('readyok')) { stockfishReady=true; engineName='Stockfish 16 (WASM)'; engineStatusEl.textContent='Stockfish 16 ready.'; }
        const m = line.match(/score cp (-?d+)/);
        const mate = line.match(/score mate (-?d+)/);
        if (m) { latestEval = parseInt(m[1],10)/100; if(evalScoreEl) evalScoreEl.textContent=(latestEval>0?'+':'')+latestEval.toFixed(1); if(evalFill) evalFill.style.width=(50+Math.max(-10,Math.min(10,latestEval))*5)+'%'; }
        if (mate) { const v=parseInt(mate[1],10); if(evalScoreEl) evalScoreEl.textContent = (v>0?'+M':'-M')+Math.abs(v); }
        const bm = line.match(/bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/);
        if (bm) {
          const u=bm[1]; const from=nameToSq ? nameToSq(u.slice(0,2)) : {r:8-Number(u[1]),c:'abcdefgh'.indexOf(u[0])};
          // inline conversion
          const fromSq = {r:8-Number(u[1]), c:'abcdefgh'.indexOf(u[0])};
          const toSq = {r:8-Number(u[3]), c:'abcdefgh'.indexOf(u[2])};
          latestBest = {from:fromSq,to:toSq,promotion:u[4]||null, piece: state.board[fromSq.r]?.[fromSq.c]};
          if(bestMoveText) bestMoveText.textContent = 'Best move: ' + u;
          maybeAutoAnalyze();
        }
      };
      worker.postMessage('uci');
    } catch (err) {
      console.warn('Stockfish failed to load', err);
      engineStatusEl.textContent = 'Stockfish unavailable (using built-in engine).';
      stockfish = null; stockfishReady=false;
    }
  }
  function analyzeWithStockfish(){
    if (!stockfishReady || !stockfish) { updateAnalysisPanel(); maybeAutoAnalyze(); return; }
    try {
      stockfish.postMessage('position fen ' + toFEN(state));
      stockfish.postMessage('go depth 14');
      engineStatusEl.textContent = 'Stockfish analyzing...';
    } catch { updateAnalysisPanel(); }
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
        if (userHighlights.has(sqKey(r,c))) sq.classList.add('user-highlight');

        // coordinates
        const showRank = vc === 0;
        const showFile = vr === 7;
        if (showCoords && showRank) {
          const rank = document.createElement('span');
          rank.className = 'coord rank';
          rank.textContent = String(8 - r);
          sq.appendChild(rank);
        }
        if (showCoords && showFile) {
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
    const mover = state.turn;
    historyStack.push(cloneState(state));
    const wasCapture = !!(move.capture || move.enPassant);
    state = makeMove(state, move);
    if (clockEnabled && clockRunning && !clockPaused) { if (mover==='w') whiteTimeMs += incrementMs; else blackTimeMs += incrementMs; }
    if (state.variant === 'threecheck' && inCheck(state.board, state.turn)) { state.checks = state.checks || {w:0,b:0}; state.checks[mover] = (state.checks[mover]||0)+1; }
    const status = gameStatus(state);
    if (status.type === 'checkmate' || status.type === 'stalemate') state.gameOver = status;
    selected = null;
    legalForSelected = [];
    animateTo = { r: move.to.r, c: move.to.c };
    animateCapture = wasCapture;
    if (state.gameOver) { stopClock(); playSound('gameover'); recordGameResult(status); }
    else if (status.type === 'check') playSound('check');
    else playSound(wasCapture ? 'capture' : 'move');
    if (clockEnabled && !state.gameOver && !clockPaused) startClock();
    render();
    updateAnalysisPanel();
    maybeAutoAnalyze();
    maybeAiMove();
    checkPuzzleProgress();
  }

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
  const cinematicNext = document.getElementById('cinematicNext');
  const cinematicPrev = document.getElementById('cinematicPrev');
  const cinematicTitle = document.getElementById('cinematicTitle');
  const cinematicSub = document.getElementById('cinematicSub');
  const cinematicSceneLabel = document.getElementById('cinematicSceneLabel');
  const cinematicFinale = document.getElementById('cinematicFinale');
  let cinematicTimers = [];
  let cinematicSceneIndex = 0;

  const CINEMATIC_SCENES = [
    {
      name: "The Opening Move",
      sub: "A game begins with one decision.",
      moves: [
        {from:{r:6,c:4}, to:{r:4,c:4}}, // e4
        {from:{r:1,c:4}, to:{r:3,c:4}}, // e5
        {from:{r:7,c:6}, to:{r:5,c:5}}, // Nf3
        {from:{r:0,c:1}, to:{r:2,c:2}}, // Nc6
        {from:{r:7,c:5}, to:{r:4,c:2}}, // Bc4
      ],
      finale: 'move'
    },
    {
      name: "The Scholar's Strike",
      sub: "A lightning attack ends the game in four moves.",
      moves: [
        {from:{r:6,c:4}, to:{r:4,c:4}}, // e4
        {from:{r:1,c:4}, to:{r:3,c:4}}, // e5
        {from:{r:7,c:5}, to:{r:4,c:2}}, // Bc4
        {from:{r:0,c:1}, to:{r:2,c:2}}, // Nc6
        {from:{r:7,c:3}, to:{r:3,c:7}}, // Qh5
        {from:{r:0,c:6}, to:{r:2,c:5}}, // Nf6
        {from:{r:3,c:7}, to:{r:1,c:5}}, // Qxf7#
      ],
      finale: 'checkmate'
    },
    {
      name: "King's Gambit",
      sub: "A bold sacrifice for speed and chaos.",
      moves: [
        {from:{r:6,c:4}, to:{r:4,c:4}}, // e4
        {from:{r:1,c:4}, to:{r:3,c:4}}, // e5
        {from:{r:6,c:5}, to:{r:4,c:5}}, // f4
        {from:{r:3,c:4}, to:{r:4,c:5}}, // exf4
        {from:{r:7,c:6}, to:{r:5,c:5}}, // Nf3
        {from:{r:1,c:6}, to:{r:2,c:6}}, // g6
      ],
      finale: 'move'
    },
    {
      name: "Queen's Gambit",
      sub: "Control the center with calm precision.",
      moves: [
        {from:{r:6,c:3}, to:{r:4,c:3}}, // d4
        {from:{r:1,c:3}, to:{r:3,c:3}}, // d5
        {from:{r:6,c:2}, to:{r:4,c:2}}, // c4
        {from:{r:3,c:3}, to:{r:4,c:2}}, // dxc4
        {from:{r:7,c:1}, to:{r:5,c:2}}, // Nc3
        {from:{r:0,c:6}, to:{r:2,c:5}}, // Nf6
      ],
      finale: 'move'
    },
    {
      name: "Castle to Safety",
      sub: "Develop, defend, then launch the king to safety.",
      moves: [
        {from:{r:6,c:4}, to:{r:4,c:4}}, // e4
        {from:{r:1,c:4}, to:{r:3,c:4}}, // e5
        {from:{r:7,c:6}, to:{r:5,c:5}}, // Nf3
        {from:{r:0,c:1}, to:{r:2,c:2}}, // Nc6
        {from:{r:7,c:5}, to:{r:4,c:2}}, // Bc4
        {from:{r:0,c:5}, to:{r:3,c:2}}, // Bc5
        {from:{r:7,c:4}, to:{r:7,c:6}, castle:'K'}, // O-O
      ],
      finale: 'castle'
    }
  ];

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

  function animateCinematicMove(from, to, castle) {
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

    // if castling, animate rook too
    let rookAnim = null;
    if (castle === 'K' || castle === 'Q') {
      const rookFrom = castle === 'K' ? {r:from.r,c:7} : {r:from.r,c:0};
      const rookTo = castle === 'K' ? {r:from.r,c:5} : {r:from.r,c:3};
      const rFromSq = getCinematicSq(rookFrom.r, rookFrom.c);
      const rToSq = getCinematicSq(rookTo.r, rookTo.c);
      const rImg = rFromSq && rFromSq.querySelector('img');
      if (rFromSq && rToSq && rImg) {
        const rf = rFromSq.getBoundingClientRect();
        const rt = rToSq.getBoundingClientRect();
        rImg.style.setProperty('--mx', (((rt.left-rf.left)/rf.width)*100) + '%');
        rImg.style.setProperty('--my', (((rt.top-rf.top)/rf.height)*100) + '%');
        rImg.classList.add('cpiece-move');
        rookAnim = { rImg, rToSq };
      }
    }

    cLater(() => {
      toSq.innerHTML = '';
      const landed = document.createElement('img');
      landed.src = img.src;
      landed.alt = img.alt;
      landed.draggable = false;
      landed.className = 'cpiece-land';
      toSq.appendChild(landed);
      img.remove();
      toSq.classList.add('glow');

      if (rookAnim) {
        rookAnim.rToSq.innerHTML = '';
        const rookLanded = document.createElement('img');
        rookLanded.src = rookAnim.rImg.src;
        rookLanded.alt = rookAnim.rImg.alt;
        rookLanded.draggable = false;
        rookLanded.className = 'cpiece-land';
        rookAnim.rToSq.appendChild(rookLanded);
        rookAnim.rImg.remove();
      }
    }, 700);
  }

  function setCinematicText(scene) {
    cinematicTitle.textContent = scene.name;
    cinematicSub.textContent = scene.sub;
    cinematicSceneLabel.textContent = 'Scene ' + (cinematicSceneIndex + 1) + ' of ' + CINEMATIC_SCENES.length;
    cinematicTitle.classList.remove('swap');
    cinematicSub.classList.remove('swap');
    void cinematicTitle.offsetWidth;
    cinematicTitle.classList.add('swap');
    cinematicSub.classList.add('swap');
  }

  function playCinematic() {
    clearCinematicTimers();
    const scene = CINEMATIC_SCENES[cinematicSceneIndex];
    setCinematicText(scene);
    cinematicFinale.textContent = '';
    cinematicFinale.className = 'cinematic-finale';
    const pos = createInitialState().board.map(row => row.slice());
    renderCinematicBoard(pos);
    cinematicBoard.classList.remove('flash');
    // stagger piece entrance
    cinematicBoard.querySelectorAll('img').forEach((img, i) => {
      img.classList.add('cpiece-enter');
      img.style.animationDelay = (i * 18) + 'ms';
    });

    let delay = 1400;
    scene.moves.forEach((m, idx) => {
      cLater(() => {
        // clear glows
        cinematicBoard.querySelectorAll('.glow').forEach(el => el.classList.remove('glow'));
        animateCinematicMove(m.from, m.to, m.castle);
        // update position model (handle castling rook)
        pos[m.to.r][m.to.c] = pos[m.from.r][m.from.c];
        pos[m.from.r][m.from.c] = null;
        if (m.castle === 'K') { pos[m.to.r][5] = pos[m.to.r][7]; pos[m.to.r][7] = null; }
        if (m.castle === 'Q') { pos[m.to.r][3] = pos[m.to.r][0]; pos[m.to.r][0] = null; }
        // capture sound for captures
        const isCapture = scene.name === "The Scholar's Strike" && idx === 6;
        const isCapture2 = scene.name === "King's Gambit" && idx === 3;
        const isCapture3 = scene.name === "Queen's Gambit" && idx === 3;
        if (isCapture || isCapture2 || isCapture3) playSound('capture'); else playSound('move');
        // flash on final move
        if (idx === scene.moves.length - 1) {
          cLater(() => {
            cinematicBoard.classList.remove('flash');
            void cinematicBoard.offsetWidth;
            cinematicBoard.classList.add('flash');
          }, 720);
        }
      }, delay);
      delay += 1100;
    });

    cLater(() => {
      cinematicBoard.querySelectorAll('.glow').forEach(el => el.classList.remove('glow'));
      if (scene.finale === 'checkmate') {
        playSound('gameover');
        cinematicFinale.textContent = 'Checkmate';
        cinematicFinale.className = 'cinematic-finale show mate';
      } else if (scene.finale === 'castle') {
        playSound('move'); cLater(() => playSound('move'), 140);
        cinematicFinale.textContent = 'King secured';
        cinematicFinale.className = 'cinematic-finale show';
      } else {
        playSound('check');
        cinematicFinale.textContent = 'The battle begins';
        cinematicFinale.className = 'cinematic-finale show';
      }
    }, delay + 240);
  }

  let pendingAiAfterCinematic = false;
  function openCinematic(sceneIndex) {
    if (typeof sceneIndex === 'number') cinematicSceneIndex = ((sceneIndex % CINEMATIC_SCENES.length) + CINEMATIC_SCENES.length) % CINEMATIC_SCENES.length;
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

  cinematicBtn.addEventListener('click', () => openCinematic(cinematicSceneIndex));
  cinematicReplay.addEventListener('click', playCinematic);
  cinematicNext.addEventListener('click', () => { cinematicSceneIndex = (cinematicSceneIndex + 1) % CINEMATIC_SCENES.length; playCinematic(); });
  cinematicPrev.addEventListener('click', () => { cinematicSceneIndex = (cinematicSceneIndex - 1 + CINEMATIC_SCENES.length) % CINEMATIC_SCENES.length; playCinematic(); });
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

  // ===== 20 more features =====
  const tournamentPlayersInput=document.getElementById('tournamentPlayers');
  const startTournamentBtn=document.getElementById('startTournamentBtn');
  const advanceTournamentBtn=document.getElementById('advanceTournamentBtn');
  const tournamentBracket=document.getElementById('tournamentBracket');
  const simulCount=document.getElementById('simulCount');
  const startSimulBtn=document.getElementById('startSimulBtn');
  const nextSimulBtn=document.getElementById('nextSimulBtn');
  const simulStatus=document.getElementById('simulStatus');
  const teamModeSelect=document.getElementById('teamModeSelect');
  const teamStatus=document.getElementById('teamStatus');
  const handicapSelect=document.getElementById('handicapSelect');
  const applyHandicapBtn=document.getElementById('applyHandicapBtn');
  const startRushBtn=document.getElementById('startRushBtn');
  const rushHintBtn=document.getElementById('rushHintBtn');
  const rushStatus=document.getElementById('rushStatus');
  const repWhite=document.getElementById('repWhite');
  const repBlack=document.getElementById('repBlack');
  const saveRepertoireBtn=document.getElementById('saveRepertoireBtn');
  const checkRepertoireBtn=document.getElementById('checkRepertoireBtn');
  const repertoireStatus=document.getElementById('repertoireStatus');
  const tablebaseBtn=document.getElementById('tablebaseBtn');
  const tablebaseStatus=document.getElementById('tablebaseStatus');
  const moveTreeBtn=document.getElementById('moveTreeBtn');
  const moveTreeEl=document.getElementById('moveTree');
  const heatmapBtn=document.getElementById('heatmapBtn');
  const threatBtn=document.getElementById('threatBtn');
  const threatStatus=document.getElementById('threatStatus');
  const startCoordBtn=document.getElementById('startCoordBtn');
  const coordAnswerBtn=document.getElementById('coordAnswerBtn');
  const coordInput=document.getElementById('coordInput');
  const coordStatus=document.getElementById('coordStatus');
  const premoveToggle=document.getElementById('premoveToggle');
  const commentaryToggle=document.getElementById('commentaryToggle');
  const animSpeedSelect=document.getElementById('animSpeedSelect');
  const moveInputSelect=document.getElementById('moveInputSelect');
  const fullscreenBtn=document.getElementById('fullscreenBtn');
  const retroBtn=document.getElementById('retroBtn');
  const threeDBtn=document.getElementById('threeDBtn');
  const commentaryBox=document.getElementById('commentaryBox');
  const compareFenA=document.getElementById('compareFenA');
  const compareFenB=document.getElementById('compareFenB');
  const compareBtn=document.getElementById('compareBtn');
  const swapCompareBtn=document.getElementById('swapCompareBtn');
  const compareResult=document.getElementById('compareResult');
  const famousGameSelect=document.getElementById('famousGameSelect');
  const loadFamousBtn=document.getElementById('loadFamousBtn');
  const nextFamousMoveBtn=document.getElementById('nextFamousMoveBtn');
  const famousStatus=document.getElementById('famousStatus');
  const timelineRange=document.getElementById('timelineRange');
  const timelineLabels=document.getElementById('timelineLabels');

  let tournament=null, simul=null, teamMode='off', rush=null, heatmapOn=false, threatsOn=false, coordTrainer=null;
  let premovesEnabled=true, commentaryEnabled=true, animSpeed='normal', moveInput='both', retroOn=false, threeDOn=false;
  let premove=null, famousGame=null, famousIndex=0;

  function renderTournament(){ if(!tournamentBracket) return; if(!tournament){ tournamentBracket.textContent='No tournament yet.'; return; } const lines=[]; lines.push('Round: '+tournament.round); tournament.matches.forEach((m,i)=>lines.push((i+1)+'. '+m.a+' vs '+m.b+(m.winner?(' — winner: '+m.winner):''))); if(tournament.champion) lines.push('Champion: '+tournament.champion); tournamentBracket.textContent=lines.join('\n'); }
  function startTournament(){ const names=(tournamentPlayersInput.value||'').split(',').map(s=>s.trim()).filter(Boolean); if(!(names.length===4||names.length===8)){ tournamentBracket.textContent='Enter 4 or 8 player names.'; return; } const matches=[]; for(let i=0;i<names.length;i+=2) matches.push({a:names[i],b:names[i+1],winner:null}); tournament={round:1,players:names,matches,champion:null,pending:names.slice()}; renderTournament(); }
  function advanceTournament(){ if(!tournament || tournament.champion) return; const next=tournament.matches.find(m=>!m.winner); if(next){ next.winner = prompt('Winner name ('+next.a+' / '+next.b+'):', next.a) || next.a; }
    const winners=tournament.matches.map(m=>m.winner).filter(Boolean);
    if(winners.length===tournament.matches.length){
      if(winners.length===1){ tournament.champion=winners[0]; renderTournament(); return; }
      const matches=[]; for(let i=0;i<winners.length;i+=2) matches.push({a:winners[i],b:winners[i+1],winner:null});
      tournament.matches=matches; tournament.round++; renderTournament();
    } else renderTournament();
  }

  function startSimul(){ const n=Number(simulCount.value||2); simul={boards:[],index:0}; for(let i=0;i<n;i++){ simul.boards.push({state:createInitialState(), name:'Board '+(i+1), result:null}); } simul.index=0; loadSimulBoard(); }
  function loadSimulBoard(){ if(!simul) return; const b=simul.boards[simul.index]; state=b.state; selected=null; legalForSelected=[]; pendingPromotion=null; historyStack=[]; render(); updateAnalysisPanel(); simulStatus.textContent='Simul: '+b.name+' ('+(simul.index+1)+'/'+simul.boards.length+')'; }
  function nextSimulBoard(){ if(!simul) return; simul.boards[simul.index].state=state; simul.index=(simul.index+1)%simul.boards.length; loadSimulBoard(); }

  function applyHandicap(){ const h=handicapSelect.value; resetGame(); if(h==='white-missing-queen'){ state.board[7][3]=null; } if(h==='black-missing-queen'){ state.board[0][3]=null; } if(h==='white-missing-rook-a'){ state.board[7][0]=null; } if(h==='black-missing-rook-a'){ state.board[0][0]=null; } if(h==='extra-time'){ whiteTimeMs += 60000; } render(); updateAnalysisPanel(); }

  function startPuzzleRush(){ rush={score:0,misses:0,endsAt:Date.now()+180000,active:true}; nextRushPuzzle(); tickRush(); }
  function nextRushPuzzle(){ if(!rush) return; const p=DAILY_PUZZLES[Math.floor(Math.random()*DAILY_PUZZLES.length)]; currentPuzzle={...p}; puzzleSolved=false; puzzleMoveIndex=0; const loaded=loadFEN(p.fen); if(loaded){ state=loaded; state.moves=[]; historyStack=[]; selected=null; legalForSelected=[]; } puzzleMeta.textContent='Puzzle Rush'; puzzlePrompt.textContent=p.prompt; render(); updateAnalysisPanel(); updateRushStatus(); }
  function tickRush(){ if(!rush) return; const left=Math.max(0,Math.ceil((rush.endsAt-Date.now())/1000)); if(left<=0){ rush.active=false; rushStatus.textContent='Puzzle Rush over! Score: '+rush.score+' (misses '+rush.misses+')'; return; } rushStatus.textContent='Time: '+left+'s • Score: '+rush.score+' • Misses: '+rush.misses; setTimeout(tickRush,500); }
  function updateRushStatus(){ if(rush && rush.active){ const left=Math.max(0,Math.ceil((rush.endsAt-Date.now())/1000)); rushStatus.textContent='Time: '+left+'s • Score: '+rush.score+' • Misses: '+rush.misses; } }
  const _oldMarkPuzzleSolved = markPuzzleSolved;
  markPuzzleSolved = function(){ if(rush && rush.active){ rush.score++; nextRushPuzzle(); return; } return _oldMarkPuzzleSolved(); };

  function saveRepertoire(){ localStorage.setItem('openchess-rep-white', repWhite.value||''); localStorage.setItem('openchess-rep-black', repBlack.value||''); repertoireStatus.textContent='Repertoire saved.'; }
  function loadRepertoire(){ repWhite.value = localStorage.getItem('openchess-rep-white')||''; repBlack.value = localStorage.getItem('openchess-rep-black')||''; }
  function checkRepertoire(){ const line=(state.moves||[]).join(' '); const rw=(repWhite.value||'').trim(); const rb=(repBlack.value||'').trim(); let msg='Current line: '+line; if(rw && line.startsWith(rw)) msg += '\nMatches White repertoire.'; if(rb && line.includes(rb)) msg += '\nContains Black repertoire line.'; if((rw && !line.startsWith(rw)) && (rb && !line.includes(rb))) msg += '\nOutside your saved repertoire.'; repertoireStatus.textContent=msg; }

  async function tablebaseLookup(){ tablebaseStatus.textContent='Looking up tablebase...'; try { const fen=toFEN(state); const res=await fetch('https://tablebase.lichess.ovh/standard?fen='+encodeURIComponent(fen)); if(!res.ok) throw new Error('HTTP '+res.status); const data=await res.json(); const best=data.moves && data.moves[0]; if(!best){ tablebaseStatus.textContent='No tablebase result for this position.'; return; } tablebaseStatus.textContent='Tablebase: '+(data.category||'info')+' • DTZ '+(data.dtz ?? '?')+' • Best: '+best.san+' ('+best.uci+')'; } catch(e){ tablebaseStatus.textContent='Tablebase unavailable (needs internet / supported endgame).'; } }

  function buildMoveTree(){ const lines=[]; const base=state; const moves=allLegalMoves(base, base.turn).slice(0,8); lines.push('Move tree for current position ('+moves.length+' shown):'); for(const m of moves){ const next=makeMove(base,m); const replies=allLegalMoves(next,next.turn).slice(0,3).map(r=>moveToText(r)).join(', '); lines.push('• '+moveToText(m)+' -> replies: '+(replies||'none')); } moveTreeEl.textContent=lines.join('\n'); }

  function toggleHeatmap(){ heatmapOn=!heatmapOn; heatmapBtn.textContent = heatmapOn ? 'Hide heatmap' : 'Toggle heatmap'; render(); }
  function toggleThreats(){ threatsOn=!threatsOn; threatBtn.textContent = threatsOn ? 'Hide threats' : 'Toggle threats'; render(); }
  function computeHeat(){ const heat=Array.from({length:8},()=>Array(8).fill(0)); for(let r=0;r<8;r++) for(let c=0;c<8;c++){ const p=state.board[r][c]; if(!p) continue; const moves=legalMovesForSquare(state,r,c); for(const m of moves){ heat[m.to.r][m.to.c]+=1; } } return heat; }
  function threatenedSquares(){ const set=new Set(); const undef=new Set(); for(let r=0;r<8;r++) for(let c=0;c<8;c++){ const p=state.board[r][c]; if(!p) continue; const attacked=isSquareAttacked(state.board,r,c,other(colorOf(p))); if(attacked){ set.add(sqKey(r,c)); const defended=isSquareAttacked(state.board,r,c,colorOf(p)); if(!defended) undef.add(sqKey(r,c)); } } return {set,undef}; }

  function startCoordTrainer(){ coordTrainer={score:0,total:0,endsAt:Date.now()+60000,target:randomSq(),active:true}; render(); tickCoord(); }
  function randomSq(){ return {r:Math.floor(Math.random()*8),c:Math.floor(Math.random()*8)}; }
  function tickCoord(){ if(!coordTrainer||!coordTrainer.active) return; const left=Math.max(0,Math.ceil((coordTrainer.endsAt-Date.now())/1000)); if(left<=0){ coordTrainer.active=false; coordStatus.textContent='Trainer done! Score: '+coordTrainer.score+'/'+coordTrainer.total; render(); return; } coordStatus.textContent='Find: '+sqName(coordTrainer.target.r,coordTrainer.target.c)+' • '+left+'s • Score '+coordTrainer.score+'/'+coordTrainer.total; setTimeout(tickCoord,400); }
  function submitCoordAnswer(){ if(!coordTrainer||!coordTrainer.active) return; const ans=(coordInput.value||'').trim().toLowerCase(); coordTrainer.total++; if(ans===sqName(coordTrainer.target.r,coordTrainer.target.c)) coordTrainer.score++; coordTrainer.target=randomSq(); coordInput.value=''; render(); tickCoord(); }

  function setAnimSpeed(v){ animSpeed=v; document.documentElement.style.setProperty('--anim-mult', v==='slow'?'1.8':v==='fast'?'0.5':v==='off'?'0':'1'); }
  function toggleFullscreen(){ appRoot.classList.toggle('fullscreen-mode'); fullscreenBtn.textContent = appRoot.classList.contains('fullscreen-mode') ? 'Exit fullscreen' : 'Fullscreen interface'; }
  function toggleRetro(){ retroOn=!retroOn; appRoot.classList.toggle('retro', retroOn); retroBtn.textContent = retroOn ? 'Retro mode on' : 'Retro mode'; }
  function toggle3D(){ threeDOn=!threeDOn; boardEl.classList.toggle('three-d', threeDOn); threeDBtn.textContent = threeDOn ? '2D board' : '3D board'; }

  function addCommentary(move){ if(!commentaryEnabled || !commentaryBox || !move) return; const parts=[]; if(move.capture) parts.push('captures material'); if(move.castle) parts.push('improves king safety by castling'); if(move.promotion) parts.push('promotes a pawn'); if(inCheck(state.board, state.turn)) parts.push('gives check'); if(typeOf(move.piece)==='p') parts.push('advances a pawn'); if(['n','b'].includes(typeOf(move.piece)) && (move.from.r===7||move.from.r===0)) parts.push('develops a piece'); if(parts.length===0) parts.push('improves position'); commentaryBox.textContent = 'Last move: '+(state.moves[state.moves.length-1]||'')+' — '+parts.join(', ')+'.'; }
  const _playMoveBase = playMove;
  playMove = function(move){ _playMoveBase(move); addCommentary(move); updateTimeline(); };

  function comparePositions(){ const a=compareFenA.value.trim(); const b=compareFenB.value.trim(); const la=loadFEN(a); const lb=loadFEN(b); if(!la||!lb){ compareResult.textContent='Invalid FEN in one or both fields.'; return; } const ma=materialBalance(la), mb=materialBalance(lb); const ea=evaluatePositionSimple(la).score, eb=evaluatePositionSimple(lb).score; compareResult.textContent = 'A material: '+ma+' | B material: '+mb+'\nA eval: '+ea.toFixed(2)+' | B eval: '+eb.toFixed(2)+'\nTurn A: '+la.turn+' | Turn B: '+lb.turn; }
  function swapCompare(){ const a=compareFenA.value.trim(); if(a){ const loaded=loadFEN(a); if(loaded){ state=loaded; historyStack=[]; selected=null; legalForSelected=[]; render(); updateAnalysisPanel(); } } }

  const FAMOUS_GAMES = {
    opera:{ name:'Morphy — Opera Game', moves:['e4','e5','Nf3','d6','d4','Bg4','dxe5','Bxf3','Qxf3','dxe5','Bc4','Nf6','Qb3','Qe7','Nc3','c6','Bg5','b5','Nxb5','cxb5','Bxb5+','Nbd7','O-O-O','Rd8','Rxd7','Rxd7','Rd1','Qe6','Bxd7+','Nxd7','Qb8+','Nxb8','Rd8#'], note:'Paul Morphy vs Duke Karl / Count Isouard, 1858.' },
    immortal:{ name:'Anderssen — Immortal Game', moves:['e4','e5','f4','exf4','Bc4','Qh4+','Kf1','b5','Bxb5','Nf6','Nf3','Qh6','d3','Nh5','Nh4','Qg5','Nf5','c6','g4','Nf6','Rg1','cxb5','h4','Qg6','h5','Qg5','Qf3','Ng8','Bxf4','Qf6','Nc3','Bc5','Nd5','Qxb2','Bd6','Bxg1','e5','Qxa1+','Ke2','Na6','Nxg7+','Kd8','Qf6+','Nxf6','Be7#'], note:'Adolf Anderssen vs Lionel Kieseritzky, 1851.' },
    deepblue:{ name:'Kasparov vs Deep Blue (1997, G6)', moves:['e4','c6','d4','d5','Nc3','dxe4','Nxe4','Nd7','Nf3','Ngf6','Nxf6+','Nxf6','h3','Bf5','Bd3','Bxd3','Qxd3','e6','Bf4','Bb4+','Bd2','Bxd2+','Qxd2','O-O','O-O-O','Qd5','c4','Qe4','Qxe4','Nxe4','Rhf1','Nd6','c5','Ne4','Ne5','f6','Nf3','Rfd8','Rfe1','Kf7','Kc2','Nf2','Rd2','Nd3','Re3','Nf4','g3','Nd5','Ree2','b6','Ne1','bxc5','dxc5','Rb8','b3','a5','Nd3','a4','Rb2','axb3+','axb3','Rxb3','Rxb3','Nxc5'], note:'Historic final game of the 1997 rematch.' }
  };
  function loadFamousGame(){ const g=FAMOUS_GAMES[famousGameSelect.value]; if(!g) return; famousGame=g; famousIndex=0; resetGame(); famousStatus.textContent=g.name+' — '+g.note; updateTimeline(); }
  function nextFamousMove(){ if(!famousGame) return; if(famousIndex>=famousGame.moves.length){ famousStatus.textContent='End of game: '+famousGame.name; return; } // play by matching legal moves to SAN-like text
    const target=famousGame.moves[famousIndex]; const legal=allLegalMoves(state,state.turn); let picked=null;
    for(const m of legal){ const san=moveToAlgebraic(state,m,state.board[m.to.r][m.to.c]); const nm=san.replace(/[+#]/g,''); const nt=target.replace(/[+#]/g,''); if(nm===nt||nm.endsWith(nt)||nt.endsWith(nm)) { picked=m; break; } }
    if(!picked){ // try simple coordinate fallback
      for(const m of legal){ if(moveToText(m).replace(/[+#]/g,'')===target.replace(/[+#]/g,'')) { picked=m; break; } }
    }
    if(!picked){ famousStatus.textContent='Could not auto-play move: '+target; return; }
    playMove(picked); famousIndex++; famousStatus.textContent=famousGame.name+' — move '+famousIndex+'/'+famousGame.moves.length; updateTimeline(); }

  function updateTimeline(){ if(!timelineRange) return; const total=state.moves.length; timelineRange.max=String(total); timelineRange.value=String(total); timelineLabels.innerHTML=''; for(let i=0;i<total;i++){ const btn=document.createElement('button'); btn.type='button'; btn.className='timeline-pill'+(i===total-1?' active':''); btn.textContent=(i+1)+'. '+state.moves[i]; btn.addEventListener('click',()=>jumpToMove(i+1)); timelineLabels.appendChild(btn); } }
  function jumpToMove(n){ // rebuild from historyStack if possible
    const start = historyStack.length ? historyStack[0] : createInitialState();
    // easier: use stored snapshots by replaying resets; use historyStack snapshots
    if(historyStack.length >= n){ state = cloneState(historyStack[n-1]); // that is before move n? adjust
      // better rebuild by replaying move strings not trivial; use snapshots approach
    }
    // simpler: rebuild by resetting and replaying SAN moves from current move list
    const moves = state.moves.slice(0, n);
    let s0 = historyStack.length ? cloneState(historyStack[0]) : createInitialState();
    // If no full history, just reload from start fresh and cannot replay SAN reliably; fallback:
    if(historyStack.length === 0){ return; }
    // rebuild
    let cur = cloneState(historyStack[0]);
    // find sequence by applying moves from snapshots
    // Use global snapshots: historyStack[i] is before move i
    if(n===0){ state=cloneState(historyStack[0]); historyStack=[cloneState(historyStack[0])]; }
    else { state = cloneState(historyStack[n]); historyStack = historyStack.slice(0,n); }
    selected=null; legalForSelected=[]; pendingPromotion=null; render(); updateAnalysisPanel(); }

  // wire events
  if(startTournamentBtn) startTournamentBtn.addEventListener('click', startTournament);
  if(advanceTournamentBtn) advanceTournamentBtn.addEventListener('click', advanceTournament);
  if(startSimulBtn) startSimulBtn.addEventListener('click', startSimul);
  if(nextSimulBtn) nextSimulBtn.addEventListener('click', nextSimulBoard);
  if(teamModeSelect) teamModeSelect.addEventListener('change', ()=>{ teamMode=teamModeSelect.value; teamStatus.textContent = teamMode==='local' ? 'Local 2v2: use Simul with 2 boards and track team score manually (Board 1 Team A vs B, Board 2 Team A vs B).' : 'Team mode off.'; });
  if(applyHandicapBtn) applyHandicapBtn.addEventListener('click', applyHandicap);
  if(startRushBtn) startRushBtn.addEventListener('click', startPuzzleRush);
  if(rushHintBtn) rushHintBtn.addEventListener('click', ()=>{ if(currentPuzzle) puzzlePrompt.textContent='Hint: '+(currentPuzzle.hint||'Look for tactics.'); });
  if(saveRepertoireBtn) saveRepertoireBtn.addEventListener('click', saveRepertoire);
  if(checkRepertoireBtn) checkRepertoireBtn.addEventListener('click', checkRepertoire);
  if(tablebaseBtn) tablebaseBtn.addEventListener('click', tablebaseLookup);
  if(moveTreeBtn) moveTreeBtn.addEventListener('click', buildMoveTree);
  if(heatmapBtn) heatmapBtn.addEventListener('click', toggleHeatmap);
  if(threatBtn) threatBtn.addEventListener('click', toggleThreats);
  if(startCoordBtn) startCoordBtn.addEventListener('click', startCoordTrainer);
  if(coordAnswerBtn) coordAnswerBtn.addEventListener('click', submitCoordAnswer);
  if(coordInput) coordInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter') submitCoordAnswer(); });
  if(premoveToggle) premoveToggle.addEventListener('change', ()=>{ premovesEnabled=premoveToggle.checked; });
  if(commentaryToggle) commentaryToggle.addEventListener('change', ()=>{ commentaryEnabled=commentaryToggle.checked; });
  if(animSpeedSelect) animSpeedSelect.addEventListener('change', ()=>setAnimSpeed(animSpeedSelect.value));
  if(moveInputSelect) moveInputSelect.addEventListener('change', ()=>{ moveInput=moveInputSelect.value; });
  if(fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);
  if(retroBtn) retroBtn.addEventListener('click', toggleRetro);
  if(threeDBtn) threeDBtn.addEventListener('click', toggle3D);
  if(compareBtn) compareBtn.addEventListener('click', comparePositions);
  if(swapCompareBtn) swapCompareBtn.addEventListener('click', swapCompare);
  if(loadFamousBtn) loadFamousBtn.addEventListener('click', loadFamousGame);
  if(nextFamousMoveBtn) nextFamousMoveBtn.addEventListener('click', nextFamousMove);
  if(timelineRange) timelineRange.addEventListener('input', ()=>{ jumpToMove(Number(timelineRange.value)); });

  // hook render for heatmap/threats/coord target
  const _renderBase = render;
  render = function(){
    _renderBase();
    if(heatmapOn){ const heat=computeHeat(); const max=Math.max(1,...heat.flat()); boardEl.querySelectorAll('.square').forEach(sq=>{ const r=Number(sq.dataset.r), c=Number(sq.dataset.c); const v=heat[r][c]/max; sq.classList.toggle('heat', v>0); sq.style.setProperty('--heat', String(v)); }); }
    if(threatsOn){ const t=threatenedSquares(); boardEl.querySelectorAll('.square').forEach(sq=>{ const k=sq.dataset.r+','+sq.dataset.c; if(t.undef.has(k)) sq.classList.add('undefended'); else if(t.set.has(k)) sq.classList.add('threat'); }); if(threatStatus) threatStatus.textContent='Threat detector on: red = attacked, orange = attacked and undefended.'; } else if(threatStatus) threatStatus.textContent='Threat detector off.';
    if(coordTrainer && coordTrainer.active){ const k=coordTrainer.target.r+','+coordTrainer.target.c; boardEl.querySelectorAll('.square').forEach(sq=>{ if(sq.dataset.r+','+sq.dataset.c===k) sq.classList.add('coord-target'); }); }
  };

  loadRepertoire();
  // wire feature events
  if (timeControlSelect) timeControlSelect.addEventListener('change', () => { customTimeWrap.style.display = timeControlSelect.value==='custom' ? 'flex' : 'none'; resetClock(); });
  if (applyTimeBtn) applyTimeBtn.addEventListener('click', () => { resetClock(); render(); });
  if (pauseClockBtn) pauseClockBtn.addEventListener('click', pauseClockToggle);
  if (layoutSelect) layoutSelect.addEventListener('change', () => { applyLayout(); saveGame(); });
  if (pieceSetSelect) pieceSetSelect.addEventListener('change', () => { pieceSet = pieceSetSelect.value; render(); saveGame(); });
  if (themeSelect) themeSelect.addEventListener('change', () => { applyThemeChoice(); saveGame(); });
  if (blindfoldToggle) blindfoldToggle.addEventListener('change', () => { blindfold = blindfoldToggle.checked; applyBlindfold(); saveGame(); });
  if (coordsToggle) coordsToggle.addEventListener('change', () => { showCoords = coordsToggle.checked; render(); saveGame(); });
  if (lightColorInput) lightColorInput.addEventListener('input', () => { if(themeSelect.value==='custom'){ applyThemeChoice(); saveGame(); } });
  if (darkColorInput) darkColorInput.addEventListener('input', () => { if(themeSelect.value==='custom'){ applyThemeChoice(); saveGame(); } });
  if (cinematicSceneSelect) cinematicSceneSelect.addEventListener('change', () => { startupScenePref = cinematicSceneSelect.value; saveGame(); });
  if (analyzeBtn) analyzeBtn.addEventListener('click', () => { if(stockfishReady) analyzeWithStockfish(); else { updateAnalysisPanel(); maybeAutoAnalyze(); } });
  if (toggleAnalysisBoardBtn) toggleAnalysisBoardBtn.addEventListener('click', () => { analysisMode=!analysisMode; toggleAnalysisBoardBtn.textContent = analysisMode ? 'Exit analysis board' : 'Analysis board'; statusEl.textContent = analysisMode ? 'Analysis board: move freely.' : statusEl.textContent; });
  if (postGameBtn) postGameBtn.addEventListener('click', postGameAnalysis);
  if (autoAnalyzeToggle) autoAnalyzeToggle.addEventListener('change', () => { autoAnalyze = autoAnalyzeToggle.checked; maybeAutoAnalyze(); });
  if (clearArrowsBtn) clearArrowsBtn.addEventListener('click', () => { userHighlights.clear(); clearArrows(); render(); });
  if (copyPgnAnnotatedBtn) copyPgnAnnotatedBtn.addEventListener('click', async () => { const pgn = toPGN(state) + (positionNotesEl?.value ? "\n\n{Notes: " + positionNotesEl.value.replace(/}/g,'') + "}" : ""); try { await navigator.clipboard.writeText(pgn); statusEl.textContent='Annotated PGN copied.'; setTimeout(render,1000);} catch { window.prompt('Copy PGN:', pgn); } });
  if (positionNotesEl) positionNotesEl.addEventListener('input', saveCurrentNote);
  if (loadPuzzleBtn) loadPuzzleBtn.addEventListener('click', loadDailyPuzzle);
  if (puzzleHintBtn) puzzleHintBtn.addEventListener('click', () => { if(!currentPuzzle) return; puzzlePrompt.textContent = 'Hint: ' + (currentPuzzle.hint || 'Look for checks, captures, and threats.'); });
  if (resetPuzzleBtn) resetPuzzleBtn.addEventListener('click', () => { if(currentPuzzle) loadDailyPuzzle(); });
  if (loadLessonBtn) loadLessonBtn.addEventListener('click', loadLesson);
  if (lessonHintBtn) lessonHintBtn.addEventListener('click', () => { const l=LESSONS[lessonSelect.value]; if(l) lessonText.textContent = l.text + ' Hint: ' + l.hint; });
  if (resetStatsBtn) resetStatsBtn.addEventListener('click', () => { stats={wins:0,losses:0,draws:0,games:0,totalMoves:0,openings:{},ratingHistory:[1200]}; localRating=1200; saveStats(); saveRating(); renderStats(); });
  if (saveGameBtn) saveGameBtn.addEventListener('click', saveCurrentGame);
  if (exportLibraryBtn) exportLibraryBtn.addEventListener('click', exportLibrary);
  if (loadSavedGameBtn) loadSavedGameBtn.addEventListener('click', loadSavedGame);
  if (deleteSavedGameBtn) deleteSavedGameBtn.addEventListener('click', deleteSavedGame);
  if (enterEditorBtn) enterEditorBtn.addEventListener('click', () => setEditorMode(!editorMode));
  if (applyEditorBtn) applyEditorBtn.addEventListener('click', applyEditorPosition);
  if (clearBoardBtn) clearBoardBtn.addEventListener('click', clearBoardForEditor);
  if (editorPiecesEl) editorPiecesEl.querySelectorAll('[data-piece]').forEach(btn => btn.addEventListener('click', () => { editorPiecesEl.querySelectorAll('.editor-piece-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); editorPiece = btn.getAttribute('data-piece'); }));
  if (variantSelect) variantSelect.addEventListener('change', () => { gameVariant = variantSelect.value; resetGame(); });

  // board right-click annotations
  boardEl.addEventListener('contextmenu', (e) => e.preventDefault());
  boardEl.addEventListener('mousedown', (e) => { if (e.button !== 2) return; const sq = boardSquareFromClient(e.clientX, e.clientY); if (!sq) return; arrowDrag = { from: sq, to: sq }; });
  window.addEventListener('mousemove', (e) => { if (!arrowDrag) return; const sq = boardSquareFromClient(e.clientX, e.clientY); if (sq) arrowDrag.to = sq; });
  window.addEventListener('mouseup', (e) => {
    if (e.button !== 2 || !arrowDrag) return;
    const from = arrowDrag.from; const to = arrowDrag.to || from;
    if (from.r===to.r && from.c===to.c) { const k = sqKey(from.r,from.c); if (userHighlights.has(k)) userHighlights.delete(k); else userHighlights.add(k); }
    else { const idx = userArrows.findIndex(a=>a.from.r===from.r&&a.from.c===from.c&&a.to.r===to.r&&a.to.c===to.c); if (idx>=0) userArrows.splice(idx,1); else userArrows.push({from,to,color:'rgba(255,170,0,0.85)'}); }
    arrowDrag = null; render();
  });

  loadGame();
  localRating = loadRating();
  savedGames = loadLibrary();
  refreshLibrary();
  renderStats();
  updatePuzzleStatus();
  applyThemeChoice();
  applyLayout();
  resetClock();
  render();
  updateAnalysisPanel();
  const pick = (startupScenePref && startupScenePref !== 'random') ? Number(startupScenePref) : Math.floor(Math.random() * CINEMATIC_SCENES.length);
  pendingAiAfterCinematic = isAiTurn() && !state.gameOver;
  openCinematic(Number.isFinite(pick) ? pick : 0);
  initStockfish().catch(()=>{});
})();