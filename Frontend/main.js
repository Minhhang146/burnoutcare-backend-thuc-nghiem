// ============================================================================
// CẤU HÌNH KẾT NỐI ONLINE (THAY 2 LINK CỦA BẠN VÀO ĐÂY)
// ============================================================================
const API_BASE = 'https://dynamic-jpg-when-antibodies.trycloudflare.com'; // Link Cloudflare Tunnel trỏ về http://127.0.0.1:8000
const GAS_URL = 'https://script.google.com/macros/s/AKfycbzQ_n6YSFuq7tfd-lIOS7fQIDSFwKTrh32Wdtq07Gnk3k0iFxZg4_Xemrez6UKxbECXMQ/exec';

// true = Nhóm Đối chứng chỉ xem điểm/mức đánh giá, KHÔNG hiện hộp gợi ý can thiệp
// false = Cả 2 nhóm đều xem gợi ý như nhau
const HIDE_ADVICE_FOR_CONTROL = true;

document.addEventListener('DOMContentLoaded', () => {
  // ========================================================================
  // 1. CHẾ ĐỘ SÁNG / TỐI
  // ========================================================================
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const htmlEl = document.documentElement;

  function setTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    localStorage.setItem('burnout_theme', theme);
    if (themeIcon) themeIcon.textContent = theme === 'light' ? '🌙' : '☀️';
  }

  setTheme(localStorage.getItem('burnout_theme') || 'light');
  themeToggleBtn?.addEventListener('click', () => {
    setTheme(htmlEl.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  });

  // ========================================================================
  // 2. QUẢN LÝ PHIÊN ĐĂNG NHẬP & GỌI GOOGLE APPS SCRIPT
  // ========================================================================
  const authView = document.getElementById('authView');
  const surveyView = document.getElementById('surveyView');
  const resultView = document.getElementById('resultView');
  const userBar = document.getElementById('userBar');
  const userNameDisplay = document.getElementById('userNameDisplay');
  const userGroupBadge = document.getElementById('userGroupBadge');
  const logoutBtn = document.getElementById('logoutBtn');

  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const authMessage = document.getElementById('authMessage');
  const regNhomSelect = document.getElementById('regNhom');

  // Tự động chọn & khóa nhóm nếu mở web qua link ?nhom=Thuc_nghiem hoặc ?nhom=Doi_chung
  const urlNhom = new URLSearchParams(window.location.search).get('nhom');
  if (urlNhom === 'Thuc_nghiem' || urlNhom === 'Doi_chung') {
    regNhomSelect.value = urlNhom;
    regNhomSelect.disabled = true;
  }

  let currentUser = JSON.parse(localStorage.getItem('burnout_user') || 'null');
  let lastSubmissionPayload = null;

  async function callGAS(payload) {
    const res = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Không kết nối được Google Sheets');
    return await res.json();
  }

  function showAuthMessage(text, isError = true) {
    authMessage.textContent = text;
    authMessage.className = `auth-msg ${isError ? 'auth-error' : 'auth-success'}`;
    authMessage.classList.remove('hidden');
  }

  function clearAuthMessage() {
    authMessage.classList.add('hidden');
  }

  function updateAuthUI() {
    if (currentUser) {
      userNameDisplay.textContent = currentUser.hoTen || currentUser.username;
      const isControl = currentUser.nhom === 'Doi_chung';
      userGroupBadge.textContent = isControl ? 'Đối chứng' : 'Thực nghiệm';
      userGroupBadge.className = `group-badge ${isControl ? 'badge-control' : 'badge-exp'}`;
      userBar.classList.remove('hidden');

      authView.classList.add('hidden');
      resultView.classList.add('hidden');
      surveyView.classList.remove('hidden');
    } else {
      userBar.classList.add('hidden');
      surveyView.classList.add('hidden');
      resultView.classList.add('hidden');
      authView.classList.remove('hidden');
    }
  }

  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    clearAuthMessage();
  });

  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    clearAuthMessage();
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthMessage();
    const btn = document.getElementById('loginSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Đang đăng nhập...';

    try {
      const res = await callGAS({
        action: 'login',
        username: document.getElementById('loginUsername').value.trim(),
        password: document.getElementById('loginPassword').value
      });
      if (res.status === 'success') {
        currentUser = res.user;
        localStorage.setItem('burnout_user', JSON.stringify(currentUser));
        loginForm.reset();
        updateAuthUI();
      } else {
        showAuthMessage(res.message || 'Đăng nhập thất bại.');
      }
    } catch (err) {
      showAuthMessage('Lỗi kết nối máy chủ Google Sheets. Hãy kiểm tra lại GAS_URL.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Đăng nhập';
    }
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAuthMessage();
    const btn = document.getElementById('regSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Đang tạo tài khoản...';

    try {
      const res = await callGAS({
        action: 'register',
        hoTen: document.getElementById('regHoTen').value.trim(),
        lop: document.getElementById('regLop').value.trim(),
        username: document.getElementById('regUsername').value.trim(),
        password: document.getElementById('regPassword').value,
        nhom: regNhomSelect.value
      });
      if (res.status === 'success') {
        currentUser = res.user;
        localStorage.setItem('burnout_user', JSON.stringify(currentUser));
        registerForm.reset();
        if (urlNhom === 'Thuc_nghiem' || urlNhom === 'Doi_chung') regNhomSelect.value = urlNhom;
        updateAuthUI();
      } else {
        showAuthMessage(res.message || 'Đăng ký thất bại.');
      }
    } catch (err) {
      showAuthMessage('Lỗi kết nối máy chủ Google Sheets. Hãy kiểm tra lại GAS_URL.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Tạo tài khoản & Bắt đầu';
    }
  });

  logoutBtn.addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('burnout_user');
    updateAuthUI();
  });

  // ========================================================================
  // 3. DỮ LIỆU CÂU HỎI KHẢO SÁT (GIỮ NGUYÊN BỘ 11 BIẾN + 11 TRIỆU CHỨNG)
  // ========================================================================
  const causesList = [
    { id: 'nn_1', text: '1. Lịch thi cử, kiểm tra diễn ra liên tục làm thời gian ôn tập bị nén chặt.' },
    { id: 'nn_2', text: '2. Lịch học dày đặc, không có ngày nghỉ trọn vẹn trong tuần.' },
    { id: 'nn_3', text: '3. Áp lực từ kỳ vọng điểm số của gia đình.' },
    { id: 'nn_4', text: '4. Bài tập về nhà của nhiều môn dồn lại cùng một lúc.' },
    { id: 'nn_5', text: '5. Không gian góc học tập ồn ào, thiếu ánh sáng hoặc dễ gây xao nhãng.' },
    { id: 'nn_6', text: '6. Việc phát sinh trong gia đình làm đảo lộn lịch sinh hoạt.' }
  ];

  const symptomsList = [
    { id: 'tc_1', text: '1. Ghi nhớ, tiếp nhận kiến thức chậm hơn bình thường.', group: 'cognitive' },
    { id: 'tc_2', text: '2. Thường xuyên trong trạng thái mệt mỏi, uể oải.', group: 'physical' },
    { id: 'tc_3', text: '3. Bị rối loạn tiêu hóa, ăn uống kém hoặc khó tiêu.', group: 'physical' },
    { id: 'tc_4', text: '4. Cảm thấy chán nản, ngán ngẩm khi ngồi vào bàn học, làm bài tập.', group: 'emotional' },
    { id: 'tc_5', text: '5. Dễ cáu gắt hơn với những việc nhỏ xung quanh.', group: 'emotional' },
    { id: 'tc_6', text: '6. Cảm thấy bản thân kém cỏi, không bằng người khác.', group: 'emotional' },
    { id: 'tc_7', text: '7. Thường xuyên bị đau đầu, cơ thể không khỏe mỗi khi bước vào giờ học.', group: 'physical' },
    { id: 'tc_8', text: '8. Bị rối loạn giấc ngủ, thức khuya vào ban đêm, và ngủ gật trên lớp.', group: 'physical' },
    { id: 'tc_9', text: '9. Thường xuyên quên lịch kiểm tra, đồ đạc, dụng cụ học tập.', group: 'cognitive' },
    { id: 'tc_10', text: '10. Liên tục trì hoãn việc học, ngồi lướt điện thoại trong vô thức để né tránh sách vở.', group: 'cognitive' },
    { id: 'tc_11', text: '11. Thường xuyên mất tập trung trong lúc học tập, làm bài.', group: 'cognitive' }
  ];

  const scaleOptions = [
    { val: 1, label: '1 - Hoàn toàn không' },
    { val: 2, label: '2 - Hiếm khi' },
    { val: 3, label: '3 - Thỉnh thoảng' },
    { val: 4, label: '4 - Thường xuyên' },
    { val: 5, label: '5 - Rất thường xuyên' }
  ];

  function renderSurveyForm() {
    const container = document.getElementById('surveyFormContainer');
    if (!container) return;

    const scaleHTML = (qList) => qList.map(q => `
      <div class="question-box">
        <div class="question-title">${q.text} <span class="required">*</span></div>
        <div class="option-grid">
          ${scaleOptions.map(opt => `
            <label class="radio-chip">
              <input type="radio" name="${q.id}" value="${opt.val}" ${opt.val === 3 ? 'checked' : ''} required>
              ${opt.label}
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');

    container.innerHTML = `
      <form id="burnoutAssessmentForm">
        <div class="question-box">
          <div class="question-title">Mức độ áp lực học tập tự cảm nhận hiện tại (0: Thoải mái &rarr; 5: Quá tải): <span class="required">*</span></div>
          <div class="option-grid">
            <label class="radio-chip"><input type="radio" name="ap_luc_tu_nhan" value="0"> 0 - Thoải mái</label>
            <label class="radio-chip"><input type="radio" name="ap_luc_tu_nhan" value="1"> 1 - Rất nhẹ</label>
            <label class="radio-chip"><input type="radio" name="ap_luc_tu_nhan" value="2"> 2 - Vừa phải</label>
            <label class="radio-chip"><input type="radio" name="ap_luc_tu_nhan" value="3" checked> 3 - Khá áp lực</label>
            <label class="radio-chip"><input type="radio" name="ap_luc_tu_nhan" value="4"> 4 - Áp lực cao</label>
            <label class="radio-chip"><input type="radio" name="ap_luc_tu_nhan" value="5"> 5 - Rất áp lực</label>
          </div>
        </div>

        <div class="grid-2-cols">
          <div class="question-box">
            <div class="question-title">Thời lượng ngủ trung bình/ngày: <span class="required">*</span></div>
            <select id="gio_ngu" required>
              <option value="Dưới 5 tiếng">Dưới 5 tiếng (Thiếu ngủ nghiêm trọng)</option>
              <option value="5–6 tiếng" selected>5–6 tiếng (Ngủ ít)</option>
              <option value="6–7 tiếng">6–7 tiếng</option>
              <option value="Trên 7 tiếng">Trên 7 tiếng</option>
            </select>
          </div>

          <div class="question-box">
            <div class="question-title">Tổng thời lượng tự học & học thêm ngoài giờ/ngày: <span class="required">*</span></div>
            <select id="gio_hoc_them" required>
              <option value="Dưới 2 tiếng">Dưới 2 tiếng</option>
              <option value="2–4 tiếng">2–4 tiếng</option>
              <option value="4–6 tiếng" selected>4–6 tiếng</option>
              <option value="Trên 6 tiếng">Trên 6 tiếng</option>
            </select>
          </div>

          <div class="question-box">
            <div class="question-title">Thời gian giải trí / lướt điện thoại mỗi ngày: <span class="required">*</span></div>
            <select id="gio_giai_tri" required>
              <option value="Dưới 1 tiếng">Dưới 1 tiếng</option>
              <option value="1–2 tiếng">1–2 tiếng</option>
              <option value="2–4 tiếng" selected>2–4 tiếng</option>
              <option value="Trên 4 tiếng">Trên 4 tiếng</option>
            </select>
          </div>

          <div class="question-box">
            <div class="question-title">Số buổi tập thể dục / vận động mỗi tuần: <span class="required">*</span></div>
            <select id="tap_the_duc" required>
              <option value="Không tập">Không tập</option>
              <option value="1–2 buổi" selected>1–2 buổi/tuần</option>
              <option value="3–4 buổi">3–4 buổi/tuần</option>
              <option value="Trên 4 buổi">Trên 4 buổi/tuần</option>
            </select>
          </div>
        </div>

        <h2 class="section-subtitle">Phần A: Nguyên nhân gây áp lực (Thang 1 - 5)</h2>
        ${scaleHTML(causesList)}

        <h2 class="section-subtitle">Phần B: Tần suất triệu chứng kiệt sức (Thang 1 - 5)</h2>
        ${scaleHTML(symptomsList)}

        <button type="submit" id="submitSurveyBtn" class="btn-primary btn-large btn-full">
          Phân tích kết quả & Lưu dữ liệu &rarr;
        </button>
      </form>
    `;

    document.getElementById('burnoutAssessmentForm').addEventListener('submit', handleSurveySubmit);
  }

  // ========================================================================
  // 4. SINH GỢI Ý HÀNH ĐỘNG (GIỮ NGUYÊN TỪ BẢN GỐC)
  // ========================================================================
  function buildActionRecommendations(riskCode, data) {
    const isShortSleep = (data.gio_ngu === 'Dưới 5 tiếng' || data.gio_ngu === '5–6 tiếng');
    const isHeavyStudy = (data.gio_hoc_them === '4–6 tiếng' || data.gio_hoc_them === 'Trên 6 tiếng');
    const isHighScreen = (data.gio_giai_tri === '2–4 tiếng' || data.gio_giai_tri === 'Trên 4 tiếng');
    const isLowSport = (data.tap_the_duc === 'Không tập' || data.tap_the_duc === '1–2 buổi');

    if (riskCode === 0) {
      const items = [
        { tag: 'Duy trì nhịp hiện tại', text: 'Hãy duy trì các thói quen tích cực và điều chỉnh những yếu tố sinh hoạt chưa phù hợp.' },
        { tag: 'Giữ thói quen tích cực', text: 'Tiếp tục ngủ đúng giờ (ưu tiên đủ 8 tiếng/đêm) và chia bài tập làm đều mỗi ngày để tránh dồn vào sát kỳ kiểm tra.' }
      ];
      if (isShortSleep) {
        items.push({ tag: 'Lưu ý nhỏ về giấc ngủ', text: `Bạn chọn mức ngủ "${data.gio_ngu}" — hãy cố gắng đi ngủ sớm hơn 30 phút để giữ sức bền lâu dài.` });
      } else if (data.tap_the_duc === 'Không tập') {
        items.push({ tag: 'Lưu ý nhỏ về vận động', text: 'Nên thêm 2–3 buổi đi bộ hoặc chơi thể thao nhẹ mỗi tuần để tăng sức đề kháng và giữ tinh thần thoải mái.' });
      }
      return {
        heading: 'Bạn nên làm gì? — Cứ duy trì nhịp hiện tại',
        intro: 'Kết quả tham khảo ở mức Thấp không loại trừ khó khăn. Hãy duy trì thói quen tốt và tìm hỗ trợ nếu cần:',
        items,
        footerNote: ''
      };
    }

    if (riskCode === 1) {
      const items = [
        { tag: 'Xem xét lại lịch sinh hoạt', text: 'Rà soát lại thời khóa biểu trong tuần: sắp xếp cố định giờ tự học, giờ nghỉ ngơi và giờ đi ngủ thay vì học dồn khi mệt.' }
      ];
      if (isShortSleep || data.tc_8 >= 4) items.push({ tag: 'Chú ý giấc ngủ', text: `Thời lượng ngủ hiện tại (${data.gio_ngu}) đang hơi thiếu. Hãy đặt mốc đi ngủ sớm hơn để đạt 8 – 8,5 tiếng/ngày và ngưng dùng điện thoại 30 phút trước khi ngủ.` });
      if (isHeavyStudy || data.nn_2 >= 4) items.push({ tag: 'Giảm mật độ học dồn', text: `Bạn đang học ngoài giờ khá nhiều (${data.gio_hoc_them}). Hãy áp dụng nhịp học 35 phút – nghỉ 10 phút và chừa ít nhất 1 buổi cuối tuần để thư giãn.` });
      if (isHighScreen || data.tc_10 >= 4 || data.nn_5 >= 4) items.push({ tag: 'Kiểm soát xao nhãng', text: `Thời gian giải trí/điện thoại (${data.gio_giai_tri}) hoặc tình trạng dễ mất tập trung có thể làm kéo dài giờ học tối. Hãy cất điện thoại sang chỗ khác trong lúc làm bài.` });
      if (isLowSport) items.push({ tag: 'Bổ sung vận động', text: 'Thêm 20–30 phút thể thao hoặc giãn cơ cuối buổi chiều giúp đầu óc tỉnh táo và giảm căng thẳng rõ rệt.' });
      if (items.length < 3) items.push({ tag: 'Phân bổ bài tập hợp lý', text: 'Ưu tiên hoàn thành bài tập các môn quan trọng vào ban ngày để buổi tối nhẹ nhàng hơn, tránh thức khuya sát giờ ngủ.' });
      return {
        heading: 'Bạn nên làm gì? — Xem xét và chú ý lịch sinh hoạt',
        intro: 'Kết quả tham khảo gợi ý cần quan tâm đến sinh hoạt. Nên sớm điều chỉnh lại lịch sinh hoạt theo các điểm dưới đây để tránh chuyển sang kiệt sức nặng:',
        items: items.slice(0, 5),
        footerNote: 'Gợi ý: Sau 1–2 tuần điều chỉnh giờ ngủ và lịch học, bạn nên làm lại khảo sát để theo dõi mức cải thiện.'
      };
    }

    const highItems = [];
    if (isShortSleep || data.tc_8 >= 4) highItems.push({ tag: 'Ưu tiên số 1: Khôi phục giấc ngủ', text: `Bạn đang ngủ "${data.gio_ngu}"${data.tc_8 >= 4 ? ' kèm dấu hiệu rối loạn giấc ngủ/ngủ gật trên lớp' : ''}. Hãy cắt việc thức khuya ôn bài, đặt mục tiêu ngủ tối thiểu 8,5 – 9 tiếng/ngày, tắt màn hình 30 phút trước khi ngủ và chợp mắt trưa 20–30 phút.` });
    if (isHeavyStudy || data.nn_2 >= 4) highItems.push({ tag: 'Giảm tải lịch học ngoài giờ', text: `Bạn ghi nhận học ngoài giờ "${data.gio_hoc_them}"${data.nn_2 >= 4 ? ' và lịch học dày đặc không có ngày nghỉ' : ''}. Hãy trao đổi với ba mẹ để tạm giảm bớt ca học thêm chưa thực sự cần thiết và giữ tối thiểu 1 buổi nghỉ trọn vẹn mỗi tuần.` });
    if (data.nn_1 >= 4 || data.nn_4 >= 4) {
      const reasons = [];
      if (data.nn_1 >= 4) reasons.push('thi cử liên tục');
      if (data.nn_4 >= 4) reasons.push('bài tập nhiều môn dồn cùng lúc');
      highItems.push({ tag: 'Chia nhỏ khối lượng ôn tập', text: `Áp lực lớn của bạn đến từ ${reasons.join(' và ')}. Hãy lập danh sách 3 việc quan trọng nhất trong ngày và học theo nhịp ngắn 25 phút học – 10 phút nghỉ (Pomodoro).` });
    }
    if (data.nn_3 >= 4 || data.nn_6 >= 4) highItems.push({ tag: 'Chia sẻ với gia đình', text: `Câu trả lời cho thấy bạn đang chịu áp lực từ ${data.nn_3 >= 4 ? 'kỳ vọng điểm số gia đình' : 'việc phát sinh làm xáo trộn lịch sinh hoạt'}. Hãy nói thẳng với ba mẹ về tình trạng mệt mỏi hiện tại để cùng điều chỉnh mục tiêu.` });
    if (isHighScreen || data.nn_5 >= 4 || data.tc_10 >= 4 || data.tc_11 >= 4 || data.tc_9 >= 4) highItems.push({ tag: 'Cắt vòng lặp trì hoãn & xao nhãng', text: `Bạn đang gặp tình trạng ${data.tc_10 >= 4 ? 'trì hoãn, lướt điện thoại để né sách vở' : 'mất tập trung/xao nhãng'} (giải trí ${data.gio_giai_tri}/ngày). Hãy để điện thoại ở phòng khác khi học và dọn gọn bàn học đủ sáng.` });
    if (data.tc_2 >= 4 || data.tc_3 >= 4 || data.tc_7 >= 4) {
      const symp = [];
      if (data.tc_2 >= 4) symp.push('mệt mỏi kéo dài');
      if (data.tc_7 >= 4) symp.push('đau đầu khi vào giờ học');
      if (data.tc_3 >= 4) symp.push('rối loạn tiêu hóa/ăn uống kém');
      highItems.push({ tag: 'Chăm sóc sức khỏe thể chất ngay', text: `Cơ thể bạn đang báo động qua biểu hiện ${symp.join(', ')}. Không bỏ bữa hay dùng nước tăng lực/cà phê để thức đêm; nếu kéo dài hãy báo phụ huynh đi kiểm tra sức khỏe.` });
    }
    if (data.tc_4 >= 4 || data.tc_5 >= 4 || data.tc_6 >= 4 || data.tc_1 >= 4) highItems.push({ tag: 'Giải tỏa cảm xúc & tránh tự tạo áp lực', text: 'Khi thấy chán học, dễ cáu gắt hoặc tự ti, hãy tạm rời bàn học 15 phút để hít thở sâu, nghe nhạc nhẹ hoặc tâm sự với bạn thân, giáo viên chủ nhiệm.' });
    if (isLowSport) highItems.push({ tag: 'Vận động nhẹ để xả stress', text: `Mức vận động của bạn đang thấp (${data.tap_the_duc}). Chỉ cần 20 phút đi bộ, chạy nhẹ hoặc giãn cơ vai gáy mỗi chiều sẽ giúp giảm rõ rệt căng thẳng.` });

    if (highItems.length === 0) {
      highItems.push(
        { tag: 'Giảm tải ngay trong 1–2 tuần tới', text: 'Tạm cắt bớt các hoạt động học thêm không bắt buộc, ưu tiên ngủ đủ 8,5 – 9 tiếng/đêm và học theo nhịp 25 phút nghỉ 10 phút.' },
        { tag: 'Tìm sự đồng hành', text: 'Chia sẻ ngay tình trạng quá tải với phụ huynh hoặc giáo viên chủ nhiệm để được hỗ trợ sắp xếp lại khối lượng học tập.' }
      );
    }

    return {
      heading: 'Bạn nên làm gì ngay? — Gợi ý cá nhân hóa theo câu trả lời của bạn',
      intro: 'Kết quả tham khảo cho thấy nên ưu tiên hỗ trợ. Dựa trên chính những điểm nổi bật bạn vừa chọn, hãy ưu tiên thực hiện ngay:',
      items: highItems.slice(0, 6),
      footerNote: '⚠️ Lưu ý quan trọng: Công cụ này chỉ hỗ trợ sàng lọc sớm. Nếu tình trạng kiệt sức, mất ngủ hoặc chán nản kéo dài trên 2 tuần, hãy chia sẻ ngay với phụ huynh, giáo viên chủ nhiệm hoặc phòng tư vấn tâm lý học đường.'
    };
  }

  // ========================================================================
  // 5. GỌI SERVER WEKA TRÊN MÁY CÁ NHÂN -> LƯU KẾT QUẢ VỀ GOOGLE SHEETS
  // ========================================================================
  async function syncResultToSheet(payload) {
    const syncBox = document.getElementById('syncStatusBox');
    if (syncBox) {
      syncBox.className = 'sync-banner sync-loading';
      syncBox.textContent = 'Đang lưu kết quả về Google Sheet...';
    }
    try {
      const res = await callGAS(payload);
      if (res.status === 'success') {
        const label = res.sheet === 'Doi_chung' ? 'Đối chứng' : 'Thực nghiệm';
        if (syncBox) {
          syncBox.className = 'sync-banner sync-ok';
          syncBox.textContent = `✓ Đã lưu thành công vào sheet "${label}" (Lần đo thứ ${res.lanDo}).`;
        }
      } else {
        throw new Error(res.message || 'Lỗi ghi dữ liệu');
      }
    } catch (err) {
      if (syncBox) {
        syncBox.className = 'sync-banner sync-err';
        syncBox.innerHTML = `Chưa lưu được về Google Sheet. <button type="button" id="retrySyncBtn" class="btn-outline btn-sm">Thử lưu lại</button>`;
        document.getElementById('retrySyncBtn')?.addEventListener('click', () => syncResultToSheet(payload));
      }
    }
  }

  async function handleSurveySubmit(e) {
    e.preventDefault();
    if (!currentUser) { updateAuthUI(); return; }

    const submitBtn = document.getElementById('submitSurveyBtn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang phân tích & lưu kết quả...';
    }

    const data = {
      ap_luc_tu_nhan: Number(document.querySelector('input[name="ap_luc_tu_nhan"]:checked')?.value || 3),
      gio_ngu: document.getElementById('gio_ngu').value,
      gio_hoc_them: document.getElementById('gio_hoc_them').value,
      gio_giai_tri: document.getElementById('gio_giai_tri').value,
      tap_the_duc: document.getElementById('tap_the_duc').value
    };

    let totalCauses = 0;
    causesList.forEach(q => {
      data[q.id] = Number(document.querySelector(`input[name="${q.id}"]:checked`)?.value || 3);
      totalCauses += data[q.id];
    });

    let totalSymptoms = 0, physicalScore = 0, emotionalScore = 0, cognitiveScore = 0;
    symptomsList.forEach(q => {
      const val = Number(document.querySelector(`input[name="${q.id}"]:checked`)?.value || 3);
      data[q.id] = val;
      totalSymptoms += val;
      if (q.group === 'physical') physicalScore += val;
      if (q.group === 'emotional') emotionalScore += val;
      if (q.group === 'cognitive') cognitiveScore += val;
    });

    const sleepMap = { 'Dưới 5 tiếng': 1, '5–6 tiếng': 2, '6–7 tiếng': 3, 'Trên 7 tiếng': 4 };
    const studyMap = { 'Dưới 2 tiếng': 1, '2–4 tiếng': 2, '4–6 tiếng': 3, 'Trên 6 tiếng': 4 };
    const phoneMap = { 'Dưới 1 tiếng': 1, '1–2 tiếng': 2, '2–4 tiếng': 3, 'Trên 4 tiếng': 4 };
    const sportMap = { 'Không tập': 0, '1–2 buổi': 1, '3–4 buổi': 2, 'Trên 4 buổi': 3 };

    const symptomCode = totalSymptoms >= 38 ? 2 : totalSymptoms >= 26 ? 1 : 0;
    const levelNames = ['Thấp', 'Trung bình', 'Cao'];
    const colors = ['var(--risk-low)', 'var(--risk-med)', 'var(--risk-high)'];

    let aiCode = null, aiConfidence = null, aiProbabilities = null;
    let sourceLabel = 'Chỉ tính điểm triệu chứng — máy chủ WEKA đang tạm dừng';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const body = new URLSearchParams({
        Ap_luc: data.ap_luc_tu_nhan,
        Gio_ngu: sleepMap[data.gio_ngu],
        Gio_hoc_ngoai: studyMap[data.gio_hoc_them],
        Gio_giai_tri: phoneMap[data.gio_giai_tri],
        The_duc: sportMap[data.tap_the_duc],
        NN1_Thi_cu: data.nn_1, NN2_Lich_hoc: data.nn_2,
        NN3_Ap_luc_GD: data.nn_3, NN4_Bai_tap: data.nn_4,
        NN5_Xao_nhang: data.nn_5, NN6_Viec_GD: data.nn_6
      });
      const apiRes = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST', body, signal: controller.signal, cache: 'no-store'
      });
      if (!apiRes.ok) throw new Error('API unavailable');
      const apiData = await apiRes.json();
      const pred = apiData.du_bao_ai;
      const keys = ['Bình thường (Thấp)', 'Nguy cơ Trung bình', 'Nguy cơ Kiệt sức Cao'];
      if (!apiData.thanh_cong || apiData.model_id !== 'WEKA_RF200_LR20_CB' || ![0,1,2].includes(pred?.muc_nguy_co)) throw new Error('Invalid prediction');
      const values = keys.map(k => pred.xac_suat_chi_tiet?.[k]);
      if (!values.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100) || Math.abs(values.reduce((a,b)=>a+b,0)-100) > 0.03) throw new Error('Invalid distribution');
      aiCode = pred.muc_nguy_co;
      aiConfidence = values[aiCode];
      aiProbabilities = Object.fromEntries(keys.map((k,i) => [k, values[i]]));
      sourceLabel = 'WEKA Soft Voting — RF200 + LR2 + ClassBalancer';
    } catch (err) {
      // Giữ cơ chế dự phòng khi máy chủ cá nhân chưa bật
    } finally {
      clearTimeout(timeoutId);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Phân tích kết quả & Lưu dữ liệu →';
      }
    }

    const riskCode = Math.max(symptomCode, aiCode ?? 0);
    const result = {
      overallBurnoutPct: Math.round(((totalSymptoms - 11) / 44) * 100),
      totalSymptoms,
      apLuc: data.ap_luc_tu_nhan,
      physicalPct: Math.round((physicalScore / 20) * 100),
      emotionalPct: Math.round((emotionalScore / 15) * 100),
      cognitivePct: Math.round((cognitiveScore / 20) * 100),
      causePct: Math.round((totalCauses / 30) * 100),
      riskCode,
      riskLevel: 'Mức hỗ trợ đề xuất: ' + levelNames[riskCode],
      riskColor: colors[riskCode],
      riskNote: 'Gợi ý dựa trên mức cao hơn giữa điểm triệu chứng và kết quả WEKA (nếu có). Không phải chẩn đoán.',
      sourceLabel,
      symptomLabel: levelNames[symptomCode],
      aiLabel: aiCode === null ? 'Chưa có kết quả (API không khả dụng)' : levelNames[aiCode],
      aiConfidence,
      aiProbabilities,
      recommendations: buildActionRecommendations(riskCode, data)
    };

    renderPercentageResult(result);

    lastSubmissionPayload = {
      action: 'save_result',
      username: currentUser.username,
      hoTen: currentUser.hoTen,
      lop: currentUser.lop,
      nhom: currentUser.nhom,
      rawData: data,
      result
    };
    await syncResultToSheet(lastSubmissionPayload);
  }

  // ========================================================================
  // 6. HIỂN THỊ KẾT QUẢ (PHÂN TÁCH HIỂN THỊ THỰC NGHIỆM / ĐỐI CHỨNG)
  // ========================================================================
  function renderPercentageResult(res) {
    const container = document.getElementById('resultContent');
    if (!container) return;

    const isControl = currentUser?.nhom === 'Doi_chung';
    const showAdvice = !(isControl && HIDE_ADVICE_FOR_CONTROL);

    const probSection = res.aiProbabilities ? `
      <div class="prob-box">
        <div class="prob-title">Phân phối xác suất lớp của mô hình WEKA (chưa hiệu chuẩn lâm sàng)</div>
        <div class="prob-grid">
          <div class="prob-item">
            <span class="prob-label">Bình thường (Thấp)</span>
            <strong class="prob-num" style="color: var(--risk-low);">${res.aiProbabilities['Bình thường (Thấp)'] ?? 0}%</strong>
          </div>
          <div class="prob-item">
            <span class="prob-label">Nguy cơ Trung bình</span>
            <strong class="prob-num" style="color: var(--risk-med);">${res.aiProbabilities['Nguy cơ Trung bình'] ?? 0}%</strong>
          </div>
          <div class="prob-item">
            <span class="prob-label">Nguy cơ Kiệt sức Cao</span>
            <strong class="prob-num" style="color: var(--risk-high);">${res.aiProbabilities['Nguy cơ Kiệt sức Cao'] ?? 0}%</strong>
          </div>
        </div>
      </div>
    ` : '';

    const getPctColor = (pct) => pct >= 70 ? 'var(--risk-high)' : pct >= 50 ? 'var(--risk-med)' : 'var(--risk-low)';

    const rec = res.recommendations;
    const adviceHTML = showAdvice ? `
      <div class="advice-box" style="border-left: 5px solid ${res.riskColor};">
        <h3 class="advice-heading">${rec.heading}</h3>
        <p class="advice-intro">${rec.intro}</p>
        <ul class="advice-list">
          ${rec.items.map(item => `
            <li class="advice-item">
              <span class="advice-tag" style="border-color: ${res.riskColor}; color: ${res.riskColor};">${item.tag}</span>
              <p class="advice-text">${item.text}</p>
            </li>
          `).join('')}
        </ul>
        ${rec.footerNote ? `<div class="advice-footer">${rec.footerNote}</div>` : ''}
      </div>
    ` : `
      <div class="advice-box" style="border-left: 5px solid var(--primary);">
        <h3 class="advice-heading">Ghi nhận khảo sát (Nhóm Đối chứng)</h3>
        <p class="advice-intro">Cảm ơn bạn đã hoàn thành phiếu đánh giá. Hệ thống đã ghi nhận điểm số lần đo này để phục vụ đối chiếu nghiên cứu. Hãy tiếp tục sinh hoạt và học tập theo thói quen hiện tại của bạn.</p>
      </div>
    `;

    container.innerHTML = `
      <div id="syncStatusBox" class="sync-banner sync-loading">Đang chuẩn bị lưu kết quả...</div>

      <div class="result-hero" style="border-top: 6px solid ${res.riskColor};">
        <span class="section-badge">${res.sourceLabel}</span>
        <p>Điểm triệu chứng chuẩn hóa (không phải xác suất mắc bệnh)</p>
        <div class="big-percent" style="color: ${res.riskColor};">${res.overallBurnoutPct}%</div>
        <h2 class="result-level" style="color: ${res.riskColor};">${res.riskLevel}</h2>
        <p class="result-note">${res.riskNote}</p>
        <div class="result-meta">
          Điểm bộ câu hỏi triệu chứng: <b>${res.totalSymptoms} / 55</b> &nbsp;|&nbsp; Áp lực tự cảm nhận: <b>${res.apLuc} / 5</b>
        </div>
        <p><b>Phân tầng theo điểm triệu chứng:</b> ${res.symptomLabel}</p>
        <p><b>Phân lớp WEKA:</b> ${res.aiLabel}</p>
      </div>

      ${adviceHTML}
      ${probSection}

      <div class="pct-breakdown">
        <h3 class="pct-section-title">Tỷ lệ phần trăm chi tiết theo 4 khía cạnh</h3>
        <div class="pct-grid">
          <div class="pct-card">
            <span class="pct-name">1. Kiệt sức Thể chất</span>
            <strong class="pct-val" style="color: ${getPctColor(res.physicalPct)};">${res.physicalPct}%</strong>
            <span class="pct-desc">Mệt mỏi, đau đầu, giấc ngủ, tiêu hóa</span>
          </div>
          <div class="pct-card">
            <span class="pct-name">2. Áp lực Cảm xúc</span>
            <strong class="pct-val" style="color: ${getPctColor(res.emotionalPct)};">${res.emotionalPct}%</strong>
            <span class="pct-desc">Chán học, cáu gắt, tự ti</span>
          </div>
          <div class="pct-card">
            <span class="pct-name">3. Nhận thức & Hành vi</span>
            <strong class="pct-val" style="color: ${getPctColor(res.cognitivePct)};">${res.cognitivePct}%</strong>
            <span class="pct-desc">Chậm tiếp thu, trì hoãn, mất tập trung</span>
          </div>
          <div class="pct-card">
            <span class="pct-name">4. Nguyên nhân Ngoại cảnh</span>
            <strong class="pct-val" style="color: ${getPctColor(res.causePct)};">${res.causePct}%</strong>
            <span class="pct-desc">Thi cử, lịch học, gia đình, bài tập</span>
          </div>
        </div>
      </div>

      <div class="result-actions">
        <button type="button" id="btnRetrySurvey" class="btn-outline btn-large">
          &larr; Làm lại khảo sát (Lần đo tiếp theo)
        </button>
      </div>
    `;

    surveyView.classList.add('hidden');
    resultView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    document.getElementById('btnRetrySurvey')?.addEventListener('click', () => {
      resultView.classList.add('hidden');
      surveyView.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  renderSurveyForm();
  updateAuthUI();
});