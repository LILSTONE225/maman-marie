(function () {
  "use strict";

  var root = document.documentElement;
  var intro = document.getElementById("intro");
  var video = document.getElementById("intro-video");
  var skip = document.getElementById("intro-skip");
  if (!intro || !video || !skip || root.classList.contains("no-intro")) return;

  var finished = false;
  var finishTimeout = window.setTimeout(finishIntro, 10000);

  function finishIntro() {
    if (finished) return;
    finished = true;
    window.clearTimeout(finishTimeout);
    intro.classList.add("intro-fading");
    intro.setAttribute("aria-hidden", "true");
    root.classList.remove("intro-active");
    video.pause();
    window.setTimeout(function () {
      intro.classList.add("is-done");
    }, 600);
  }

  skip.addEventListener("click", finishIntro);
  video.addEventListener("ended", finishIntro);
  video.addEventListener("error", finishIntro);
  video.src = "assets/video/intro.mp4";
  var playback = video.play();
  if (playback && typeof playback.catch === "function") playback.catch(finishIntro);
})();
