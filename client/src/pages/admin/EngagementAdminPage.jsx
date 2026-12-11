import { useState, useEffect } from 'react';
import { Gamepad2, Tag, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

export function EngagementAdminPage() {
  const [coupons, setCoupons] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [error, setError] = useState('');

  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 0,
    source: 'admin',
  });

  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    category: 'food_trivia',
    timeLimitSeconds: 90,
    passingScorePercent: 60,
    rewardPoints: 50,
    rewardCouponId: '',
  });

  const [questionForms, setQuestionForms] = useState({});

  const loadData = async () => {
    try {
      const [cRes, qRes] = await Promise.all([api.get('/engagement/coupons'), api.get('/engagement/quizzes')]);
      setCoupons(cRes.data.data || []);
      setQuizzes(qRes.data.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/engagement/coupons', {
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount) || 0,
      });
      setCouponForm({ code: '', title: '', discountType: 'percentage', discountValue: 10, minOrderAmount: 0, source: 'admin' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCoupon = async (id) => {
    await api.delete(`/engagement/coupons/${id}`);
    loadData();
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/engagement/quizzes', {
        ...quizForm,
        timeLimitSeconds: Number(quizForm.timeLimitSeconds),
        passingScorePercent: Number(quizForm.passingScorePercent),
        rewardPoints: Number(quizForm.rewardPoints),
        rewardCouponId: quizForm.rewardCouponId || null,
      });
      setQuizForm({
        title: '',
        description: '',
        category: 'food_trivia',
        timeLimitSeconds: 90,
        passingScorePercent: 60,
        rewardPoints: 50,
        rewardCouponId: '',
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const updateQDraft = (quizId, field, value) => {
    setQuestionForms((prev) => ({
      ...prev,
      [quizId]: {
        questionText: '',
        opt0: '',
        opt1: '',
        opt2: '',
        opt3: '',
        correctOptionIndex: 0,
        explanation: '',
        ...(prev[quizId] || {}),
        [field]: value,
      },
    }));
  };

  const handleAddQuestion = async (e, quizId) => {
    e.preventDefault();
    const q = questionForms[quizId];
    if (!q?.questionText) return;
    try {
      await api.post(`/engagement/quizzes/${quizId}/questions`, {
        questionText: q.questionText,
        options: [q.opt0, q.opt1, q.opt2, q.opt3].map((s) => (s || '').trim()).filter(Boolean),
        correctOptionIndex: Number(q.correctOptionIndex) || 0,
        explanation: q.explanation || '',
      });
      setQuestionForms((prev) => ({ ...prev, [quizId]: {} }));
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Quizzes, Offers & Coupons</h2>
        <p className="text-sm text-slate-500">Engage waiting guests with food trivia & reward coupons validated on backend.</p>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      {/* Coupons Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Tag className="h-4 w-4 text-orange-600" /> Discount Coupons & Quiz Rewards
        </h3>

        <form onSubmit={handleCreateCoupon} className="grid gap-3 sm:grid-cols-6">
          <input
            required
            placeholder="CODE (e.g. SAVE15)"
            value={couponForm.code}
            onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase font-semibold"
          />
          <input
            required
            placeholder="Offer Title"
            value={couponForm.title}
            onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <select
            value={couponForm.discountType}
            onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="percentage">% Off</option>
            <option value="flat">Flat ₹ Off</option>
          </select>
          <input
            type="number"
            required
            min={1}
            placeholder="Value"
            value={couponForm.discountValue}
            onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            Create Coupon
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <div key={c._id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
              <div>
                <span className="rounded bg-orange-50 px-2 py-0.5 font-mono text-xs font-bold text-orange-800">{c.code}</span>
                <p className="mt-1 text-sm font-semibold text-slate-900">{c.title}</p>
                <p className="text-xs text-slate-500">
                  {c.discountType === 'percentage' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} · Used {c.usedCount}x
                </p>
              </div>
              <button type="button" onClick={() => handleDeleteCoupon(c._id)} className="text-slate-400 hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quizzes Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Gamepad2 className="h-4 w-4 text-orange-600" /> Waiting-Time Quizzes
        </h3>

        <form onSubmit={handleCreateQuiz} className="grid gap-3 sm:grid-cols-4 rounded-xl bg-slate-50 p-4 border border-slate-200">
          <input
            required
            placeholder="Quiz Title"
            value={quizForm.title}
            onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-2"
          />
          <select
            value={quizForm.category}
            onChange={(e) => setQuizForm({ ...quizForm, category: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="food_trivia">Food Trivia</option>
            <option value="indian_food">Indian Food Knowledge</option>
            <option value="general_knowledge">General Knowledge</option>
            <option value="restaurant_special">Restaurant Special</option>
          </select>
          <select
            value={quizForm.rewardCouponId}
            onChange={(e) => setQuizForm({ ...quizForm, rewardCouponId: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">No Reward Coupon</option>
            {coupons.map((c) => (
              <option key={c._id} value={c._id}>
                Reward: {c.code}
              </option>
            ))}
          </select>
          <input
            placeholder="Short description"
            value={quizForm.description}
            onChange={(e) => setQuizForm({ ...quizForm, description: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-2"
          />
          <input
            type="number"
            min={15}
            placeholder="Timer (sec)"
            value={quizForm.timeLimitSeconds}
            onChange={(e) => setQuizForm({ ...quizForm, timeLimitSeconds: e.target.value })}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white">
            <Plus className="h-4 w-4" /> Create Quiz
          </button>
        </form>

        <div className="space-y-5">
          {quizzes.map((quiz) => {
            const qDraft = questionForms[quiz._id] || {};
            return (
              <div key={quiz._id} className="rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-base font-bold text-slate-900">{quiz.title}</h4>
                    <p className="text-xs text-slate-500">
                      {quiz.category} · {quiz.timeLimitSeconds}s · {quiz.questions?.length || 0} questions · {quiz.attemptCount || 0} plays
                      {quiz.rewardCouponId ? ` · Unlocks ${quiz.rewardCouponId.code}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/engagement/quizzes/${quiz._id}/toggle`, {});
                        loadData();
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        quiz.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {quiz.isActive ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/engagement/quizzes/${quiz._id}`);
                        loadData();
                      }}
                      className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Existing questions */}
                <div className="space-y-2">
                  {(quiz.questions || []).map((q, idx) => (
                    <div key={q._id} className="flex items-start justify-between rounded-xl bg-slate-50 p-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {idx + 1}. {q.questionText}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {q.options.map((opt, oi) => (
                            <span
                              key={oi}
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                                oi === q.correctOptionIndex ? 'bg-emerald-100 text-emerald-800 font-semibold' : 'bg-white text-slate-600'
                              }`}
                            >
                              {oi === q.correctOptionIndex && <CheckCircle2 className="h-3 w-3" />}
                              {opt}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.delete(`/engagement/quizzes/questions/${q._id}`);
                          loadData();
                        }}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Question Form */}
                <form onSubmit={(e) => handleAddQuestion(e, quiz._id)} className="grid gap-2 sm:grid-cols-2 border-t border-slate-100 pt-3">
                  <input
                    required
                    placeholder="New question..."
                    value={qDraft.questionText || ''}
                    onChange={(e) => updateQDraft(quiz._id, 'questionText', e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
                  />
                  <input
                    required
                    placeholder="Option 1"
                    value={qDraft.opt0 || ''}
                    onChange={(e) => updateQDraft(quiz._id, 'opt0', e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Option 2"
                    value={qDraft.opt1 || ''}
                    onChange={(e) => updateQDraft(quiz._id, 'opt1', e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <input
                    placeholder="Option 3"
                    value={qDraft.opt2 || ''}
                    onChange={(e) => updateQDraft(quiz._id, 'opt2', e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <input
                    placeholder="Option 4"
                    value={qDraft.opt3 || ''}
                    onChange={(e) => updateQDraft(quiz._id, 'opt3', e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <select
                    value={qDraft.correctOptionIndex ?? 0}
                    onChange={(e) => updateQDraft(quiz._id, 'correctOptionIndex', e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <option value={0}>Correct: Option 1</option>
                    <option value={1}>Correct: Option 2</option>
                    <option value={2}>Correct: Option 3</option>
                    <option value={3}>Correct: Option 4</option>
                  </select>
                  <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white">
                    + Add Question
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
