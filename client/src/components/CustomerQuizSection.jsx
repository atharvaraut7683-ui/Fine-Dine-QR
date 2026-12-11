import { useState, useEffect, useCallback } from 'react';
import { Trophy, Clock, Award, Play, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';

function getOrCreatePlayerSession() {
  let id = localStorage.getItem('dineqr_player_session');
  if (!id) {
    id = `dq_player_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('dineqr_player_session', id);
  }
  return id;
}

export function CustomerQuizSection({ slug, quizzes, tableInfo, onUnlockCoupon }) {
  const [activeQuizData, setActiveQuizData] = useState(null);
  const [playerName, setPlayerName] = useState('');
  const [playerPhone, setPlayerPhone] = useState('');
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await api.get(`/public/menu/${slug}/leaderboard`);
      setLeaderboard(res.data.data.leaderboard || []);
    } catch {
      // ignore
    }
  }, [slug]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const handleSubmitQuiz = useCallback(async () => {
    if (!activeQuizData || result) return;
    try {
      const quiz = activeQuizData.quiz;
      const elapsed = Math.max(1, quiz.timeLimitSeconds - secondsLeft);
      const formattedAnswers = Object.entries(answers).map(([questionId, selectedOptionIndex]) => ({
        questionId,
        selectedOptionIndex,
      }));
      const res = await api.post(`/public/menu/${slug}/quizzes/${quiz._id}/submit`, {
        playerSessionId: getOrCreatePlayerSession(),
        playerName: playerName.trim() || 'Guest Diner',
        playerPhone: playerPhone.trim(),
        tableNumber: tableInfo?.tableNumber || '',
        answers: formattedAnswers,
        timeTakenSeconds: elapsed,
      });
      const data = res.data.data;
      setResult(data);
      if (data.rewardCouponCode && onUnlockCoupon) {
        onUnlockCoupon(data.rewardCouponCode);
      }
      loadLeaderboard();
    } catch (err) {
      setError(err.message);
    }
  }, [activeQuizData, result, secondsLeft, answers, slug, playerName, playerPhone, tableInfo, onUnlockCoupon, loadLeaderboard]);

  useEffect(() => {
    if (!activeQuizData || result) return;
    if (secondsLeft <= 0) {
      handleSubmitQuiz();
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [activeQuizData, secondsLeft, result, handleSubmitQuiz]);

  const startQuiz = async (quizId) => {
    setError('');
    setResult(null);
    setAnswers({});
    try {
      const res = await api.get(`/public/menu/${slug}/quizzes/${quizId}`);
      const data = res.data.data;
      setActiveQuizData(data);
      setSecondsLeft(data.quiz.timeLimitSeconds || 90);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {error && <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</div>}

      {!activeQuizData ? (
        <>
          <div className="rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 p-5 text-white shadow-sm">
            <h3 className="text-lg font-bold">Play While Your Food Cooks!</h3>
            <p className="mt-1 text-xs text-orange-50">
              Score high on food & heritage trivia to unlock instant discount coupons and climb today’s table leaderboard.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Player Details</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your nickname (for leaderboard)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                value={playerPhone}
                onChange={(e) => setPlayerPhone(e.target.value)}
                placeholder="Phone (optional, for bonus loyalty pts)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {quizzes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No active trivia quizzes right now.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {quizzes.map((q) => (
                <div key={q._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 uppercase">
                        {q.category.replace('_', ' ')}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {q.timeLimitSeconds}s
                      </span>
                    </div>
                    <h4 className="mt-2 text-base font-bold text-slate-900">{q.title}</h4>
                    <p className="mt-1 text-xs text-slate-500">{q.description}</p>
                    <p className="mt-2 text-xs font-semibold text-emerald-700">
                      {q.questionCount} questions · Pass {q.passingScorePercent}% {q.hasCouponReward ? '· Coupon Reward!' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startQuiz(q._id)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
                  >
                    <Play className="h-4 w-4" /> Start Quiz
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : result ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="text-center space-y-2">
            <Award className={`mx-auto h-12 w-12 ${result.passed ? 'text-emerald-600' : 'text-amber-500'}`} />
            <h3 className="text-xl font-extrabold text-slate-900">
              Score: {result.score}/{result.maxScore} ({result.percentage}%)
            </h3>
            <p className="text-sm font-medium text-slate-700">{result.rewardMessage}</p>
            {result.rewardCouponCode && (
              <div className="inline-block rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 font-mono text-sm font-bold text-emerald-800">
                Coupon Unlocked: {result.rewardCouponCode}
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            {result.breakdowns.map((b, idx) => (
              <div key={b.questionId} className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-start gap-2 font-semibold text-slate-800">
                  {b.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  )}
                  <span>
                    {idx + 1}. {b.questionText}
                  </span>
                </div>
                {b.explanation && <p className="mt-1 pl-6 text-slate-500">{b.explanation}</p>}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveQuizData(null)}
            className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-bold text-white"
          >
            Back to Quizzes
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900">{activeQuizData.quiz.title}</h3>
              <p className="text-xs text-slate-500">{activeQuizData.questions.length} Questions</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
              <Clock className="h-3.5 w-3.5" /> {secondsLeft}s
            </span>
          </div>

          <div className="space-y-5">
            {activeQuizData.questions.map((q, idx) => (
              <div key={q._id} className="space-y-2">
                <p className="text-sm font-bold text-slate-900">
                  {idx + 1}. {q.questionText}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const chosen = answers[q._id] === oIdx;
                    return (
                      <button
                        type="button"
                        key={oIdx}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q._id]: oIdx }))}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          chosen
                            ? 'border-orange-600 bg-orange-50 text-orange-900'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSubmitQuiz}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
          >
            Submit Answers
          </button>
        </div>
      )}

      {/* Daily Leaderboard */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" /> Today’s Leaderboard
        </h4>
        {leaderboard.length === 0 ? (
          <p className="text-xs text-slate-400">Be the first guest to top today’s board!</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {leaderboard.map((row, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-700">
                    {idx + 1}
                  </span>
                  <div>
                    <span className="font-semibold text-slate-900">{row.playerName}</span>
                    {row.tableNumber && <span className="ml-1.5 text-slate-400">· Table {row.tableNumber}</span>}
                  </div>
                </div>
                <span className="font-bold text-orange-600">
                  {row.score}/{row.maxScore} ({row.timeTakenSeconds}s)
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
