// ==========================================
// QUẢN LÝ TÀI KHOẢN (LOCALSTORAGE)
// ==========================================
function getUsers() {
  const raw = localStorage.getItem("weatherUsers");
  return raw ? JSON.parse(raw) : [];
}

function saveUsers(users) {
  localStorage.setItem("weatherUsers", JSON.stringify(users));
}

function getCurrentUser() {
  const raw = localStorage.getItem("weatherCurrentUser");
  return raw ? JSON.parse(raw) : null;
}

function setCurrentUser(userObj) {
  if (userObj) {
    localStorage.setItem("weatherCurrentUser", JSON.stringify(userObj));
  } else {
    localStorage.removeItem("weatherCurrentUser");
  }
}
function requireLogin() {
  const user = getCurrentUser();
  if (!user) {
    sessionStorage.setItem("authNotice", "Vui lòng đăng nhập hoặc đăng ký để sử dụng SkyCast Weather.");
    window.location.href = "auth.html";
  }
}


document.addEventListener("DOMContentLoaded", function () {
  const guestView = document.getElementById("guestView");
  const loggedInView = document.getElementById("loggedInView");
  const profileUsername = document.getElementById("profileUsername");
  const profileEmail = document.getElementById("profileEmail");
  const logoutBtn = document.getElementById("logoutBtn");

  const loginTabBtn = document.getElementById("loginTabBtn");
  const registerTabBtn = document.getElementById("registerTabBtn");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const msgEl = document.getElementById("authMessage");

  function showMessage(text, isSuccess) {
    msgEl.style.color = isSuccess ? "#16a34a" : "#dc2626";
    msgEl.textContent = text;
  }
  const notice = sessionStorage.getItem("authNotice");
if (notice) {
  showMessage(notice, false);
  sessionStorage.removeItem("authNotice");
}


  function updateView() {
    const user = getCurrentUser();
    if (user) {
      guestView.style.display = "none";
      loggedInView.style.display = "block";
      profileUsername.textContent = user.username;
      profileEmail.textContent = user.email;
    } else {
      guestView.style.display = "block";
      loggedInView.style.display = "none";
    }
  }

  function switchTab(tab) {
    msgEl.textContent = "";
    if (tab === "register") {
      loginForm.style.display = "none";
      registerForm.style.display = "block";
      registerTabBtn.classList.add("active");
      loginTabBtn.classList.remove("active");
    } else {
      registerForm.style.display = "none";
      loginForm.style.display = "block";
      loginTabBtn.classList.add("active");
      registerTabBtn.classList.remove("active");
    }
  }

  loginTabBtn.addEventListener("click", function () {
    switchTab("login");
  });

  registerTabBtn.addEventListener("click", function () {
    switchTab("register");
  });

  // Đăng ký
  registerForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const username = document.getElementById("regUsername").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;
    const confirm = document.getElementById("regConfirmPassword").value;

    if (username.length < 3) {
      showMessage("Tên đăng nhập cần ít nhất 3 ký tự.", false);
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      showMessage("Vui lòng nhập Gmail hợp lệ.", false);
      return;
    }
    if (password.length < 4) {
      showMessage("Mật khẩu cần ít nhất 4 ký tự.", false);
      return;
    }
    if (password !== confirm) {
      showMessage("Mật khẩu nhập lại không khớp.", false);
      return;
    }

    const users = getUsers();
    const existed = users.some(
      (u) =>
        u.username.toLowerCase() === username.toLowerCase() ||
        u.email.toLowerCase() === email
    );
    if (existed) {
      showMessage("Tên đăng nhập hoặc Gmail này đã tồn tại.", false);
      return;
    }

    const newUser = { username: username, email: email, password: password };
    users.push(newUser);
    saveUsers(users);
    setCurrentUser({ username: newUser.username, email: newUser.email });
    registerForm.reset();

    showMessage("Đăng ký thành công! Đang chuyển về trang chủ...", true);
    setTimeout(function () {
      window.location.href = "index.html";
    }, 800);
  });

  // Đăng nhập
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const identifier = document.getElementById("loginIdentifier").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const users = getUsers();
    const matched = users.find(
      (u) =>
        (u.username.toLowerCase() === identifier ||
          u.email.toLowerCase() === identifier) &&
        u.password === password
    );

    if (!matched) {
      showMessage("Sai tên đăng nhập/Gmail hoặc mật khẩu.", false);
      return;
    }

    setCurrentUser({ username: matched.username, email: matched.email });
    loginForm.reset();

    showMessage("Đăng nhập thành công! Đang chuyển về trang chủ...", true);
    setTimeout(function () {
      window.location.href = "index.html";
    }, 800);
  });

  // Đăng xuất
  logoutBtn.addEventListener("click", function () {
    setCurrentUser(null);
    updateView();
    showMessage("Bạn đã đăng xuất.", true);
  });

  updateView();
});
