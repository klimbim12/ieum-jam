// 계정 탈퇴 (index.html 이 불러요). 내가 올린 글과 내 정보를 모두 지우고, 마지막에 구글 로그인 기록까지 지워요
// 도중에 끊겨도 다시 누르면 남은 것부터 이어서 지워요. 이름(users)은 맨 뒤에 지워서, 그전에 끊기면 회원으로 남아 있어요
// 신고된 쪽지(noteReports)는 운영자가 확인할 때까지 남겨 둬요
// 회원마다 문서 하나씩 있는 자리. 새 기능이 회원 자료를 저장하면 여기에 더하고, 보안 규칙에서 본인이 지울 수 있게 해 주세요
const MINE = ["avatars", "birthdays", "gameScores", "rhythmScores", "emojiScores", "chosungScores", "pairScores", "pitchScores", "ppikScores", "quizScores", "noteSent", "noteStops", "admins"];
const LATER = ["scoreKey", "joins", "realNames", "teamOf", "hostNotes", "hosts"]; // 아직 규칙에 없을 수 있는 자리(악보 비밀번호, 가입 기록, 실제 이름, 1부 무대의 팀, 나만 보는 진행 대본과 진행자 표시). 규칙이 막으면 저장된 것도 없으니 건너뛰어요
// 깜짝 합주의 자리에서 빠져요. 곡의 채워진 파트(f), 자리, 내 기록이 함께 바뀌어야 규칙이 받아 줘요. 아무도 안 남으면 곡도 지워요 (surprise.js 도 써요)
// k: 운영자가 남의 자리를 비울 때 그 자리 (남의 기록은 못 읽어서요)
export const outCrew = async (F, db, u, id, k) => {
  // 마지막 한 분이 빠지면 대화방도 없어지니 남은 글을 먼저 지워요
  const c = k ? null : (await F.getDoc(F.doc(db, "crew", id))).data(); if (c?.o && !c.s && Object.keys(c.f).length === 1) for (const d of (await F.getDocs(F.collection(db, "crew", id, "say"))).docs) await F.deleteDoc(d.ref);
  return F.runTransaction(db, async tx => {
  const at = F.doc(db, "crew", id), in1 = F.doc(db, "crewMe", u, "in", id), s = (await tx.get(at)).data(), w = k ? { k } : (await tx.get(in1)).data(); if (!w) return; // 회원이 더한 자리(x)는 빠질 때 함께 없어져요. 밝혀진 뒤에는 자리만 지워요
  const P = k => new F.FieldPath(k, w.k), no = F.deleteField();
  if (s && !s.s && Object.keys(s.f).length > 1) tx.update(at, P("f"), no, ...(s.v?.[w.k] ? [P("v"), no] : []), ...(s.g ? ["g", no] : []), ...(s.x?.includes(w.k) ? ["need", s.need.filter(k => k !== w.k), "x", s.x.filter(k => k !== w.k)] : [])); else if (s && !s.s) tx.delete(at); tx.delete(F.doc(at, "seat", w.k)); tx.delete(in1);
}); };
// 예전 추천곡 상자(box)에서 내 파트를 빼요. 상자의 수와 내 기록은 함께 바뀌어야 규칙이 받아 줘요. 아무 파트도 안 남으면 곡도 지워요 (surprise.js 도 써요)
export const outBox = (F, db, w) => F.runTransaction(db, async tx => {
  const b = F.doc(db, "box", w.b), d = (await tx.get(b)).data(), n = {}; if (d) for (const k in d.n) { const v = d.n[k] - (w.p.includes(k) ? 1 : 0); if (v > 0) n[k] = v; }
  if (d) Object.keys(n).length ? tx.update(b, { n }) : tx.delete(b); tx.delete(F.doc(db, "boxWho", w.id));
});
const FRESH = 4 * 6e4; // 구글은 로그인한 지 5분이 안 됐을 때만 계정을 지워 줘요

// track: 저장이 늦으면 알려 주는 포장, busy(on): 지우기 시작하거나 멈출 때, purgeSong(id): 지운 곡의 악보와 대화 정리, now(): 지금 모집하는 달, owner(): 주인 계정인지, done(): 다 끝났을 때
export function createBye({ mn, F, A, auth, db, dlg, esc, track, standalone, busy, purgeSong, now, owner, done }) {
  const { doc, collection, query, where } = F, BACK = "om-leave";
  let working = false, authAt = 0, has = null;

  const rows = q => F.getDocsFromServer(q).then(s => s.docs.map(d => ({ ...d.data(), id: d.id, ref: d.ref }))); // 곡에는 ref(참고 링크) 칸이 있어서 문서 주소를 뒤에 적어요
  const maybe = q => rows(q).catch(e => { if (e.code === "permission-denied") return []; throw e; }); // 규칙에 아직 없는 자리는 건너뛰어요
  // 내가 남긴 것을 모두 찾아요 (지운 곡과 지난달 것까지)
  async function gather(u) {
    // 이름까지 지운 뒤에 끊겼으면 이제 회원이 아니라서 다른 자리는 읽을 수 없어요. 그 글들은 이름보다 먼저 지웠으니 비었다고 보고, 쪽지와 내 정보만 마저 지워요
    const member = (await F.getDocFromServer(doc(db, "users", u))).exists(), rows2 = member ? rows : maybe;
    const [[songs, stage, revs, coms, chat, files, got, sent, blocks], bd, lounge, talk, poems, poemC, notices, noticeC, reads, dayC, dayR, photos, real, surveys, jams, boxed, giftG, giftT, ideas, ...wish] = await Promise.all([Promise.all([
      collection(db, "songs"), collection(db, "stage1"), collection(db, "reviews"), collection(db, "reviewComments"), F.collectionGroup(db, "chat"), F.collectionGroup(db, "files"),
      query(collection(db, "notes"), where("to", "==", u)), query(collection(db, "notes"), where("from", "==", u)), collection(db, "noteBlocks", u, "who")
    ].map(rows2)), F.getDocFromServer(doc(db, "birthdays", u)).then(d => d.exists()).catch(e => { if (!member && e.code === "permission-denied") return false; throw e; }),
      maybe(collection(db, "lounge")), maybe(collection(db, "loungeComments")), // 무대 뒤 수다
      maybe(collection(db, "poems")), maybe(collection(db, "poemComments")), // 이음시락실
      maybe(collection(db, "notices")), maybe(collection(db, "noticeComments")), ...["readings", "dayComments", "dayReacts"].map(c => maybe(query(collection(db, c), where("u", "==", u)))), // 공지와 거기 달린 댓글, 시 낭송 신청, 오늘의 시 댓글과 반응
      maybe(query(collection(db, "photos"), where("u", "==", u))), // 이음갤러리
      F.getDocFromServer(doc(db, "realNames", u)).then(d => d.exists(), () => false), // 실제 이름. 안내에 적기만 하고, 지우는 것은 LATER 가 해요
      maybe(collection(db, "surveys")).then(l => Promise.all(l.map(s => F.getDocFromServer(doc(s.ref, "a", u))))).then(l => l.filter(d => d.exists())), // 뒤풀이 조사에 한 내 답
      maybe(collection(db, "crewMe", u, "in")).then(l => Promise.all(l.map(async w => ({ ...w, says: await maybe(query(collection(db, "crew", w.id, "say"), where("i", "==", w.i))), done: !!(await F.getDocFromServer(doc(db, "crew", w.id))).data()?.s })))), // 깜짝 합주의 내 자리와 익명 대화방에 쓴 글
      maybe(query(collection(db, "boxWho"), where("u", "==", u))), // 추천곡 상자에 넣은 내 파트
      ...["u", "to"].map(k => maybe(query(collection(db, "mileGifts"), where(k, "==", u)))), // 이음마일리지 선물: 준 것과 받은 것
      Promise.all(["makerIdeas", "makerPicks"].map(c => maybe(query(collection(db, c), where("u", "==", u))))).then(l => l.flat()), // 의상 제작자로서 보낸 영감과 추천한 코디
      ...["u", "to"].map(k => maybe(query(collection(db, "wishes"), where(k, "==", u))))]); // 생일 축하 댓글: 내가 쓴 것과 받은 것
    const mine = new Set(songs.filter(s => s.by === u).map(s => s.id)), inMine = x => mine.has(x.ref.parent.parent.id), parts = s => Object.keys(s.parts || {}).filter(k => s.parts[k].includes(u));
    // 후기, 수다, 시: 내 글(달린 댓글과 함께)과, 남의 글에 단 내 댓글
    const board = (posts, coms) => { const my = posts.filter(p => p.u === u); return [my.map(p => ({ ...p, coms: coms.filter(c => c.r === p.id) })), coms.filter(c => c.u === u && !my.some(p => p.id === c.r))]; };
    const [myRevs, myComs] = board(revs, coms), [myTalk, myTalkComs] = board(lounge, talk), [myPoems, myPoemComs] = board(poems, poemC), liked = l => l.filter(p => p.u !== u && (p.h || []).includes(u));
    return {
      songs: songs.filter(s => mine.has(s.id)), stage: stage.filter(s => s.by === u),
      joined: songs.filter(s => !mine.has(s.id) && parts(s).length).map(s => ({ ...s, mine: parts(s) })),
      revs: myRevs, coms: myComs, talk: myTalk, talkComs: myTalkComs, likes: liked(lounge), talkComLikes: liked(talk),
      poems: myPoems, poemComs: myPoemComs, poemLikes: liked(poems), reads, dayComs: dayC, dayReacts: dayR, noticeComs: noticeC.filter(c => c.u === u), noticeReacts: [...notices, ...noticeC.filter(c => c.u !== u)].filter(n => n.rx?.[u]), // 반응은 공지와 남의 댓글에 한 것
      hearts: revs.filter(r => r.u !== u && (r.h || []).includes(u)), reacts: revs.filter(r => r.u !== u && r.rx?.[u]),
      chat: chat.filter(m => m.u === u && !inMine(m)), files: files.filter(f => f.u === u && !inMine(f)), notes: [...got, ...sent.filter(s => !got.some(g => g.id === s.id))], blocks, bd, real, surveys, boxed, crews: jams.filter(w => !w.done), jams: jams.filter(w => w.done).flatMap(w => [{ ref: doc(db, "crew", w.id, "seat", w.k) }, w]), jamSays: jams.flatMap(w => w.says), // 아직 안 밝혀진 자리는 비워서 다른 분이 채울 수 있게, 밝혀진 것은 자리만 지워요
      photos, ideas, wishes: wish.flat(),
      gifts: [...giftG.filter(g => g.k === "m"), ...giftT.filter(g => g.k === "a" || g.g === 1 || g.g === 3)] // 아직 안 받은 선물은 준 분에게 돌아가게 남겨요. 운영자로서 준 기록도 남아요
    };
  }

  async function wipe(u, x, step) {
    // 한 번에 조금씩 저장해요. 통장(mile)을 함께 지우면 글마다 받은 마일리지를 따로 빼지 않아도 규칙이 받아 줘요
    const send = track(b => b.commit()), noMile = b => b.delete(doc(db, "mile", u));
    const each = async (list, f, also, n = 20) => { for (let i = 0; i < list.length; i += n) { const b = F.writeBatch(db); also?.(b); list.slice(i, i + n).forEach(v => f(b, v)); await send(b); } };
    const del = (b, v) => b.delete(v.ref);
    step("다른 곡에 적은 이름을 빼는 중");
    await each(x.joined, (b, s) => {
      const a = s.mine.flatMap(k => [new F.FieldPath("parts", k), F.arrayRemove(u)]);
      if (!s.order) a.push("order", Object.keys(s.parts)); if (s.link == null) a.push("link", ""); // 보안 규칙이 두 칸을 꼭 확인해요
      b.update(s.ref, ...a);
    });
    await each(x.chat, del);
    await each(x.files, (b, f) => { for (let i = 0; i < (f.n || 0); i++) b.delete(doc(f.ref, "chunks", String(i))); del(b, f); }, null, 5);
    await each(x.jamSays, del); for (const w of x.crews) await track(outCrew)(F, db, u, w.id);
    for (const w of x.boxed) await track(outBox)(F, db, w); // 상자의 파트 수도 함께 줄여요
    step("후기, 수다 글, 시, 댓글을 지우는 중");
    await each(x.hearts, (b, r) => b.update(r.ref, { h: F.arrayRemove(u) }), noMile);
    await each(x.reacts, (b, r) => b.update(r.ref, new F.FieldPath("rx", u), F.deleteField()), noMile);
    await each(x.coms, del, noMile);
    await each(x.wishes, del);
    await each([...x.likes, ...x.talkComLikes, ...x.poemLikes], (b, p) => b.update(p.ref, { h: F.arrayRemove(u) }));
    await each(x.noticeReacts, (b, p) => b.update(p.ref, new F.FieldPath("rx", u), F.deleteField()));
    await each([...x.talkComs, ...x.poemComs, ...x.noticeComs, ...x.reads, ...x.dayComs, ...x.dayReacts], del);
    for (const r of [...x.revs, ...x.talk, ...x.poems]) { // 글과 거기 달린 댓글, 라운지 사진과 악보는 함께 지워야 규칙이 받아 줘요
      const b = F.writeBatch(db); noMile(b); del(b, r); if (r.ref.parent.id === "lounge") ["loungePics/" + r.id, "loungeThumbs/" + r.id, ...Array.from({ length: r.f?.n || 0 }, (_, i) => `loungeFiles/${r.id}-${i}`)].forEach(k => b.delete(doc(db, k)));
      r.coms.slice(0, 400).forEach(c => del(b, c)); await send(b);
      await each(r.coms.slice(400), del);
      if (r.coms.some(c => c.p)) await each(await maybe(query(collection(db, "loungeComPics"), where("r", "==", r.id))), del); // 수다 댓글에 붙은 사진
    }
    await each(await maybe(query(collection(db, "loungeComPics"), where("u", "==", u))), del); // 내가 댓글에 올린 사진
    await each(await maybe(query(collection(db, "loungeFiles"), where("u", "==", u))), del); // 글을 올리다 끊겨서 남은 악보 조각
    await each(await maybe(query(collection(db, "readingFiles"), where("u", "==", u))), del, null, 8); // 시 낭송 신청에 올린 음악
    await each(x.photos, (b, p) => { del(b, p); b.delete(doc(db, "photoPics", p.id)); }, null, 8); // 작은 사진과 큰 사진은 함께 지워야 규칙이 받아 줘요. 규칙이 한 묶음에서 확인할 수 있는 문서가 스무 개라서 여덟 장씩
    step("올린 곡을 지우는 중");
    await each([...x.songs, ...x.stage], del, noMile);
    for (const s of x.songs) await purgeSong(s.id);
    step("내 정보를 지우는 중");
    const me = b => { noMile(b); b.delete(doc(db, "users", u)); };
    await each([...x.surveys, ...x.jams, ...x.gifts, ...x.ideas, ...x.notes, ...x.blocks], del, me); // 마감된 뒤풀이 조사의 답은 이름을 지우는 중일 때만 지울 수 있어요
    await each(MINE.map(c => ({ ref: doc(db, c, u) })), del, me);
    for (const c of LATER) await F.deleteDoc(doc(db, c, u)).catch(e => { if (e.code !== "permission-denied") throw e; });
  }

  // ----- 화면 -----
  const $ = s => dlg.querySelector(s), fresh = () => Date.now() - authAt < FRESH;
  const show = (body, btns) => { dlg.innerHTML = `<div class="dl"><h2 id="byeT" tabindex="-1">계정 탈퇴</h2>${body}${btns || ""}</div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $("#byeT").focus(); };
  const btn = (k, t, c = "ghost") => `<button type="button" class="${c}" data-b="${k}">${t}</button>`;
  const warn = t => t ? `<p class="warn" role="alert" style="margin:0">${t}</p>` : "";
  const SHUT = btn("shut", "그만두기");

  function list(msg) {
    const x = has, n = (l, t) => l.length ? t.replace("#", l.length) : "", live = x.songs.filter(s => /^\d{4}-\d\d$/.test(s.m)), u = auth.currentUser.uid;
    const with_ = live.filter(s => Object.values(s.parts || {}).flat().some(v => v !== u)), soon = with_.filter(s => s.m >= now()), team = x.stage.filter(s => s.m >= now());
    const line = (...a) => a.filter(Boolean).join(", ");
    const li = [
      [line(n(live, "2부 곡 #개"), n(x.stage.filter(s => /^\d{4}-\d\d$/.test(s.m)), "1부 곡 #개")), "곡에 딸린 대화방과 악보도 함께 지워져요"],
      [line(n(x.revs, "후기 #개"), n(x.coms, "댓글 #개"), n([...new Set([...x.hearts, ...x.reacts].map(r => r.id))], "반응한 후기 #개"), n(x.wishes, "주고받은 생일 축하 #개")), ""],
      [line(n(x.talk, esc(mn("l")) + " 글 #개"), n(x.talkComs, "수다 댓글 #개"), n([...x.likes, ...x.talkComLikes], "공감한 글과 댓글 #개")), ""],
      [line(n(x.poems, esc(mn("s")) + "에 올린 시 #편"), n(x.poemComs, "시 댓글 #개"), n(x.poemLikes, "공감한 시 #편"), n(x.reads, "시 낭송 신청 #개")), ""],
      [line(n(x.dayComs, "오늘의 시 댓글 #개"), n(x.dayReacts, "반응한 오늘의 시 #편")), ""],
      [n(x.photos, esc(mn("a")) + "에 올린 사진 #장"), ""],
      [line(n(x.noticeComs, "공지 댓글 #개"), n(x.noticeReacts, "반응한 공지와 댓글 #개")), ""],
      [line(n(x.joined, "다른 곡 #개에 적은 내 이름"), n(x.chat.filter(m => !m.p), "대화방 글 #개"), n([...x.files, ...x.songs.filter(s => s.m === "0-lib")], "내가 올린 악보 #개")), ""],
      [`닉네임, ${x.real ? "실제 이름, " : ""}${x.bd ? "생일, " : ""}캐릭터, 이음마일리지${x.gifts.length ? "와 선물 기록" : ""}, 게임 기록${x.surveys.length ? ", " + "뒤풀이 조사 답" : ""}${x.ideas.length ? ", 의상 제작자로 남긴 영감과 추천 코디" : ""}`, ""], [n(x.notes, "주고받은 쪽지 #개"), "신고된 쪽지는 운영자가 확인할 때까지 남아요"]
    ].filter(l => l[0]);
    show(`${warn(msg)}${owner() ? warn("이음의 주인 계정이에요. 시험 삼아 누르지 마세요.") : ""}
      <p style="margin:0">탈퇴하면 아래 내용이 모두 지워지고, <b>다시 되살릴 수 없어요.</b></p>
      <ul class="my" style="margin:0">${li.map(([a, b]) => `<li style="display:block">${a}${b ? `<br><small style="color:var(--mute)">${b}</small>` : ""}</li>`).join("")}</ul>
      ${soon.length ? warn(`<b>다른 분이 참여 중인 곡이 ${soon.length}곡 있어요.</b> 탈퇴하면 그분들의 합주도 함께 사라져요.<br>${soon.map(s => `${Number(s.m.slice(5))}월 "${esc(s.t)}"`).join(", ")}`) : ""}
      ${team.length ? warn(`<b>1부 공연 순서에서도 ${team.length}곡이 빠져요.</b><br>${team.map(s => `${Number(s.m.slice(5))}월 ${esc(s.team)} "${esc(s.t)}"`).join(", ")}`) : ""}
      ${fresh() ? "" : `<p class="hint" style="font-size:15px">본인인지 구글 로그인으로 한 번 확인해요.</p>`}`, SHUT + btn("next", "계속하기", "pri"));
  }
  // 빠르게 두 번 눌러도 탈퇴되지 않게, "계속하기"가 있던 자리에 "그만두기"가 와요
  const sure = msg => show(`${warn(msg)}<p style="margin:0;font-size:18px"><b>정말 탈퇴할까요?</b><br>지운 글과 기록은 운영자도 되살릴 수 없어요.</p>`, btn("go", "네, 모두 지우고 탈퇴하기") + btn("shut", "그만두기", "pri"));

  async function open(msg) {
    if (working) return; const u = auth.currentUser; if (!u) return;
    show('<p style="margin:0">지워질 내용을 찾고 있어요…</p>', SHUT);
    try { const [x, t] = await Promise.all([gather(u.uid), u.getIdTokenResult()]); authAt = Date.parse(t.authTime) || 0; if (!dlg.open || auth.currentUser !== u) return; has = x; list(msg); }
    catch (e) { console.error(e); if (dlg.open) show(warn("불러오지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요."), SHUT); }
  }
  async function next() {
    if (fresh()) return sure();
    const p = new A.GoogleAuthProvider(), u = auth.currentUser; p.setCustomParameters({ login_hint: u.email || "" });
    try {
      // 홈 화면 앱에서는 로그인할 때처럼 페이지가 넘어갔다 돌아와요. 돌아오면 resume 이 이 창을 다시 열어요
      if (standalone) { sessionStorage.setItem(BACK, u.uid); return await A.reauthenticateWithRedirect(u, p); }
      await A.reauthenticateWithPopup(u, p); authAt = Date.now(); if (dlg.open) sure();
    } catch (e) {
      if (/popup-closed|cancelled-popup/.test(e.code)) return;
      console.error(e); if (dlg.open) list(/user-mismatch/.test(e.code) ? "지금 로그인한 계정과 다른 계정이에요. 같은 구글 계정을 골라 주세요." : /popup-blocked/.test(e.code) ? "구글 창이 막혔어요. 한 번 더 눌러 주세요." : "본인 확인을 하지 못했어요. 다시 해 주세요.");
    }
  }
  async function go() {
    if (working) return; if (!fresh()) return list("시간이 조금 지났어요. 한 번 더 확인해 주세요.");
    const u = auth.currentUser, step = t => { const p = $("#byeS"); if (p) p.textContent = t + "…"; };
    working = true; busy(true); show('<p style="margin:0" id="byeS" role="status">시작하는 중…</p><p class="hint" style="font-size:15px">끝날 때까지 이 창을 닫지 마세요.</p>');
    try {
      await wipe(u.uid, await gather(u.uid), step); step("구글 로그인 기록을 지우는 중");
      try { for (const k of Object.keys(localStorage)) if (k.endsWith("-" + u.uid)) localStorage.removeItem(k); } catch (e) {}
      done(); await A.deleteUser(u); working = false;
    } catch (e) {
      console.error(e); working = false; busy(false);
      if (/recent-login/.test(e.code)) authAt = 0;
      open("아직 다 지우지 못했어요. 인터넷 연결을 확인하고, 아래에서 한 번 더 눌러 주세요. 남은 것부터 이어서 지워요.");
    }
  }
  dlg.addEventListener("click", e => { const b = e.target.closest("[data-b]")?.dataset.b; if (b) ({ shut: () => dlg.close(), next, go })[b](); });
  dlg.addEventListener("cancel", e => { if (working) e.preventDefault(); });
  dlg.addEventListener("close", () => { if (working && auth.currentUser) dlg.showModal(); }); // 뒤로 가기를 두 번 눌러도 끝날 때까지 떠 있어요
  // 홈 화면 앱에서 본인 확인을 하고 돌아왔을 때
  function resume(u) { let b = null; try { b = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); } catch (e) {} if (b === u) open(); }
  return { open: () => open(), resume, working: () => working };
}
