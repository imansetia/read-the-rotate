// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_SIZE, MIN_CROWD, betterThan, insert, loadBoard, parseBoard, parseScores, rankOf, recordScore, saveBoard } from './booth.ts';

const board = [{ name: 'AAA', score: 900 }, { name: 'BBB', score: 500 }];

test('rankOf places a score, ties below older scores, zero never ranks', () => {
    assert.equal(rankOf(board, 1000), 0);
    assert.equal(rankOf(board, 500), 2);
    assert.equal(rankOf(board, 0), -1);
    const full = Array.from({ length: BOARD_SIZE }, () => ({ name: 'ZZZ', score: 300 }));
    assert.equal(rankOf(full, 300), -1);
    assert.equal(rankOf(full, 301), 0);
});

test('insert keeps the board sorted and capped', () => {
    assert.deepEqual(insert(board, { name: 'CCC', score: 700 }).map(e => e.name), ['AAA', 'CCC', 'BBB']);
    const full = Array.from({ length: BOARD_SIZE }, (_, i) => ({ name: 'ZZZ', score: 1000 - i }));
    assert.equal(insert(full, { name: 'NEW', score: 2000 }).length, BOARD_SIZE);
    assert.equal(insert(full, { name: 'LOW', score: 1 }), full);
});

test('parseBoard survives junk in storage', () => {
    assert.deepEqual(parseBoard(null), []);
    assert.deepEqual(parseBoard('not json'), []);
    assert.deepEqual(parseBoard('{"a":1}'), []);
    assert.deepEqual(parseBoard('[{"name":"abcd","score":5},{"name":3},{"name":"x","score":9}]'),
        [{ name: 'X', score: 9 }, { name: 'ABC', score: 5 }]);
});

test('betterThan waits for a crowd, then counts strictly lower scores', () => {
    assert.equal(betterThan([100, 200], 500), undefined);
    const crowd = [100, 200, 300, 400, 500];
    assert.equal(crowd.length, MIN_CROWD);
    assert.equal(betterThan(crowd, 350), 60);
    assert.equal(betterThan(crowd, 500), 80); // a tie is not a win
    assert.equal(betterThan(crowd, 50), 0);
    assert.equal(betterThan(crowd, 999), 100);
});

test('parseScores keeps numbers only', () => {
    assert.deepEqual(parseScores('[1,"x",null,2.5]'), [1, 2.5]);
    assert.deepEqual(parseScores('oops'), []);
    assert.deepEqual(parseScores('{"a":1}'), []);
});

test('storage write failures keep leaderboard and score history in memory', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key: string) => key.endsWith('/leaderboard')
                ? JSON.stringify(board)
                : JSON.stringify([5, 10, 15, 20, 25]),
            setItem: () => { throw new Error('storage is full'); },
        },
    });

    try {
        const updatedBoard = [{ name: 'NEW', score: 1000 }];
        saveBoard(updatedBoard);
        assert.deepEqual(loadBoard(), updatedBoard);

        assert.deepEqual(recordScore(30), [5, 10, 15, 20, 25]);
        assert.deepEqual(recordScore(35), [5, 10, 15, 20, 25, 30]);
    } finally {
        if (original) Object.defineProperty(globalThis, 'localStorage', original);
        else delete (globalThis as { localStorage?: Storage }).localStorage;
    }
});
