var el = function (id) {
    return document.getElementById(id);
  },
  two = function (n) {
    return ("0" + n).slice(-2);
  },
  week = "일월화수목금토";
var offset = 0,
  last = "",
  feed = [],
  source = 0,
  page = 0,
  busy = false,
  active = false,
  updated = 0;
function kst() {
  return new Date(Date.now() + 32400000);
}
function hour(h) {
  return (h < 12 ? "오전 " : "오후 ") + (h % 12 || 12);
}
function clock() {
  var t = kst(),
    h = t.getUTCHours(),
    s = hour(h).split(" "),
    key = t.toISOString().slice(0, 10);
  el("clock").innerHTML =
    "<span>" + s[0] + "</span> " + s[1] + ":" + two(t.getUTCMinutes());
  document.body.className = h >= 23 || h < 7 ? "night" : "";
  if (last !== key) {
    last = key;
    offset = 0;
    calendar();
    el("date").textContent =
      t.getUTCFullYear() +
      "년 " +
      (t.getUTCMonth() + 1) +
      "월 " +
      t.getUTCDate() +
      "일 " +
      week[t.getUTCDay()] +
      "요일";
  }
}
function calendar() {
  var t = kst(),
    date = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + offset, 1)),
    m = date.getUTCMonth(),
    y = date.getUTCFullYear(),
    out = "",
    notes = [],
    lm,
    ld;
  el("month").textContent = y + "년 " + (m + 1) + "월 · 음력 병기";
  el("prev").disabled = y <= 2026 && m === 0;
  el("next").disabled = y >= 2035 && m === 11;
  for (var i = 0; i < 7; i++) out += "<i>" + week[i] + "</i>";
  for (i = 0; i < date.getUTCDay(); i++) out += "<div></div>";
  while (date.getUTCMonth() === m) {
    var key = date.toISOString().slice(0, 10),
      d = date.getUTCDate(),
      w = date.getUTCDay(),
      holiday = holidaysKR[key];
    if (lunar[key]) {
      var pair = lunar[key].split(".");
      lm = pair[0];
      ld = +pair[1];
    }
    if (holiday) notes.push(d + "일 " + holiday);
    out +=
      '<div class="' +
      (key === last
        ? "now"
        : holiday || w === 0
          ? "red"
          : w === 6
            ? "blue"
            : "") +
      '">' +
      d +
      "<small>" +
      (lm ? lm + "." + ld : "") +
      "</small></div>";
    ld++;
    date.setUTCDate(d + 1);
  }
  el("days").innerHTML = out;
  el("holiday").textContent =
    notes.join("  ·  ") || "이번 달은 별도 공휴일이 없습니다";
}
el("prev").onclick = function () {
  offset--;
  calendar();
};
el("next").onclick = function () {
  offset++;
  calendar();
};
el("today").onclick = function () {
  offset = 0;
  calendar();
};
function grade(v, fine) {
  if (v == null || !isFinite(v) || v < 0) return "자료 없음";
  var x = Math.round(v),
    c = fine ? [15, 35, 75] : [30, 80, 150],
    i = x <= c[0] ? 0 : x <= c[1] ? 1 : x <= c[2] ? 2 : 3;
  return (
    '<span style="color:' +
    ["#86cbff", "#7fe4bc", "#ffca80", "#ff9797"][i] +
    '">' +
    ["좋음", "보통", "나쁨", "매우 나쁨"][i] +
    "</span>" +
    x +
    " ㎍/㎥"
  );
}
function sky(n) {
  return n === 0
    ? "맑음"
    : n === 1
      ? "대체로 맑음"
      : n === 2
        ? "구름 조금"
        : n === 3
          ? "흐림"
          : n <= 48
            ? "안개"
            : n <= 57
              ? "이슬비"
              : n <= 67
                ? "비"
                : n <= 77
                  ? "눈"
                  : n <= 82
                    ? "소나기"
                    : n <= 86
                      ? "눈 소나기"
                      : "뇌우";
}
var latest = null,
  dailyMode = false;
function showWeather(a) {
  latest = a;
  var r = Math.round;
  el("current").innerHTML =
    "<strong>" +
    r(a.tempC) +
    "°</strong>　" +
    sky(a.weatherCode) +
    "<br>체감 " +
    r(a.feelsLikeC) +
    "°　최저 " +
    r(a.lowC) +
    "°　최고 " +
    r(a.highC) +
    "°<br><small>습도 " +
    a.humidity +
    "%　바람 " +
    (a.windKmh / 3.6).toFixed(1) +
    " m/s</small>";
  el("dust").innerHTML =
    "미세먼지　" +
    grade(a.pm10, false) +
    "<br>초미세먼지　" +
    grade(a.pm25, true) +
    "<br><small>서울 예측 농도 · 국내 등급 기준</small>";
  el("hours").innerHTML =
    dailyMode && a.daily
      ? a.daily
          .slice(0, 5)
          .map(function (x) {
            return (
              "<div><small>" +
              x.date.slice(5).replace("-", "/") +
              "</small><br>" +
              sky(x.weatherCode) +
              " " +
              r(x.lowC) +
              "° ~ " +
              r(x.highC) +
              "°<br><small>강수 " +
              x.precipProbMax +
              "%</small></div>"
            );
          })
          .join("")
      : (a.hourly || [])
          .slice(0, 7)
          .map(function (x) {
            return (
              "<div><small>" +
              hour(+x.time.slice(11, 13)) +
              "시</small><br>" +
              sky(x.weatherCode) +
              " " +
              r(x.tempC) +
              "°<br><small>강수 " +
              x.precipProb +
              "%</small></div>"
            );
          })
          .join("");
}
var names = ["연합뉴스", "한겨레"];
function news() {
  var box = el("news"),
    list = [];
  box.textContent = "";
  for (var i = 0; i < 8; i++)
    for (var j = 0; j < 2; j++)
      if ((!source || source === j + 1) && feed[j] && feed[j][i])
        list.push([j, feed[j][i]]);
  if (page * 5 >= list.length) page = 0;
  if (!list.length) box.textContent = "기사를 가져오지 못했습니다";
  list.slice(page * 5, page * 5 + 5).forEach(function (row) {
    var a = document.createElement("a"),
      tag = document.createElement("small");
    tag.textContent = names[row[0]];
    a.appendChild(tag);
    a.appendChild(document.createTextNode(row[1].Title));
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.href = row[1].Link;
    box.appendChild(a);
  });
}
el("source").onclick = function () {
  source = (source + 1) % 3;
  this.textContent = source ? names[source - 1] : "전체";
  page = 0;
  news();
};
el("more").onclick = function () {
  page++;
  news();
};
function market(data) {
  feed = data;
  news();
  el("prices").textContent = "";
  [3, 2].forEach(function (i) {
    var q = data[i],
      d = document.createElement("div"),
      b = document.createElement("strong"),
      s = document.createElement("small");
    d.textContent = i === 3 ? "원·달러 환율" : "코스피 지수";
    b.textContent = q ? q.ClosePrice + (i === 3 ? "원" : "") : "자료 없음";
    if (q) {
      var n = Number(q.FluctuationsRatio),
        t = q.LocalTradedAt || "";
      s.textContent =
        (n > 0 ? "+" : "") +
        q.FluctuationsRatio +
        "%　" +
        t.slice(5, 10).replace("-", "/") +
        " " +
        hour(+t.slice(11, 13)) +
        t.slice(13, 16);
      s.style.color = n > 0 ? "#ffacaa" : n < 0 ? "#8ed0ff" : "";
    }
    d.appendChild(b);
    d.appendChild(s);
    el("prices").appendChild(d);
  });
}
function get(path, body) {
  return new Promise(function (ok, fail) {
    var x = new XMLHttpRequest();
    x.open(body ? "POST" : "GET", "/api/" + path);
    x.timeout = 18000;
    x.onload = function () {
      if (x.status !== 200) {
        fail(x.status);
        return;
      }
      try {
        ok(JSON.parse(x.responseText));
      } catch (e) {
        fail(0);
      }
    };
    x.onerror = x.ontimeout = function () {
      fail(0);
    };
    if (body) x.setRequestHeader("Content-Type", "application/json");
    x.send(body ? JSON.stringify(body) : null);
  });
}
function lock(text) {
  active = false;
  el("lock").hidden = false;
  el("board").hidden = true;
  el("notice").textContent = text;
  el("login").hidden = false;
}
function refresh() {
  if (!active || busy || document.hidden) return;
  busy = true;
  el("status").textContent = "자료를 확인하고 있습니다…";
  var msg = [];
  function error(n) {
    if (n === 401 || n === 403) lock("다시 로그인해 주세요");
  }
  Promise.all([
    get("weather")
      .then(function (d) {
        showWeather(d.weather[0]);
      })
      .catch(function (e) {
        error(e);
        msg.push("날씨 갱신 실패");
        el("current").textContent = "날씨 자료 없음";
        el("hours").textContent = "";
        el("dust").textContent = "";
      }),
    get("seoul")
      .then(function (a) {
        market(a);
        if (!a[0] || !a[1] || !a[2] || !a[3]) msg.push("일부 자료 없음");
      })
      .catch(function (e) {
        error(e);
        market([]);
        msg.push("뉴스·시세 갱신 실패");
      }),
  ]).then(function () {
    busy = false;
    updated = Date.now();
    var t = kst();
    el("status").textContent =
      hour(t.getUTCHours()) +
      ":" +
      two(t.getUTCMinutes()) +
      " 확인　" +
      msg.join(" · ") +
      "　날씨 Open-Meteo · 시세 네이버페이 증권 (지연 가능)";
  });
}
function login(body) {
  get("auth", body)
    .then(function (a) {
      if (!a.authenticated && a.required) {
        lock("접속 비밀번호를 입력하세요");
        return;
      }
      active = true;
      el("lock").hidden = true;
      el("board").hidden = false;
      clock();
      refresh();
    })
    .catch(function (n) {
      lock(
        n === 429
          ? "잠시 후 다시 시도하세요"
          : n === 401
            ? "비밀번호를 확인하세요"
            : "연결 또는 서버 설정을 확인하세요",
      );
    });
}
el("login").onsubmit = function (e) {
  e.preventDefault();
  login({ passcode: el("pin").value });
  el("pin").value = "";
};
el("refresh").onclick = refresh;
function tick() {
  if (!document.hidden && active) {
    clock();
    if (Date.now() - updated >= 600000) refresh();
  }
}
document.addEventListener("visibilitychange", tick);
setInterval(tick, 5000);
login();
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(function () {});
function toggle(id, fn) {
  el(id).onclick = fn;
  el(id).onkeydown = function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };
}
toggle("clock", function () {
  var large = el("board").classList.toggle("large");
  try {
    localStorage.setItem("seoulClock", large ? "1" : "0");
  } catch (e) {}
});
try {
  if (localStorage.getItem("seoulClock") === "1")
    el("board").classList.add("large");
} catch (e) {}
toggle("hours", function () {
  dailyMode = !dailyMode;
  if (latest) showWeather(latest);
});
