const lazyVideos = document.querySelectorAll("video[data-src]:not(.nine-grid video)");

const hydrateVideo = (video) => {
  if (!video.src) {
    video.src = video.dataset.src;
    video.load();
  }
};

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (entry.isIntersecting) {
          hydrateVideo(video);
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    },
    { rootMargin: "360px 0px" },
  );

  lazyVideos.forEach((video) => observer.observe(video));
} else {
  lazyVideos.forEach((video) => {
    hydrateVideo(video);
    video.play().catch(() => {});
  });
}

document.querySelectorAll("[data-comparison-viewer]").forEach((viewer) => {
  const track = viewer.querySelector("[data-comparison-track]");
  const slides = Array.from(viewer.querySelectorAll("[data-comparison-slide]"));
  const prevButton = viewer.querySelector("[data-comparison-prev]");
  const nextButton = viewer.querySelector("[data-comparison-next]");
  let currentIndex = 0;

  const updateComparison = () => {
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    prevButton.disabled = currentIndex === 0;
    nextButton.disabled = currentIndex === slides.length - 1;

    slides.forEach((slide, index) => {
      const video = slide.querySelector("video");
      if (!video) {
        return;
      }

      if (index === currentIndex) {
        hydrateVideo(video);
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  };

  prevButton.addEventListener("click", () => {
    currentIndex = Math.max(0, currentIndex - 1);
    updateComparison();
  });

  nextButton.addEventListener("click", () => {
    currentIndex = Math.min(slides.length - 1, currentIndex + 1);
    updateComparison();
  });

  updateComparison();
});

// Keep all nine views in the selected result group playing together.
document.querySelectorAll('[data-reenactment-carousel]').forEach((carousel) => {
  const track = carousel.querySelector('[data-reenactment-track]');
  const slides = Array.from(track.children);
  const prev = carousel.querySelector('[data-reenactment-prev]');
  const next = carousel.querySelector('[data-reenactment-next]');
  const position = carousel.parentElement.querySelector('[data-reenactment-position]');
  let current = -1;
  let visible = false;
  let generation = 0;
  const pauseAll = () => slides.forEach(slide => slide.querySelectorAll('video').forEach(video => video.pause()));
  const ready = (video) => new Promise(resolve => {
    hydrateVideo(video);
    if (video.readyState >= 3 || video.error) { resolve(); return; }
    const done = () => {
      video.removeEventListener('canplay', done);
      video.removeEventListener('error', done);
      resolve();
    };
    video.addEventListener('canplay', done, { once: true });
    video.addEventListener('error', done, { once: true });
  });
  const playCurrent = async () => {
    const run = ++generation;
    pauseAll();
    if (!visible || current < 0) return;
    const videos = Array.from(slides[current].querySelectorAll('video'));
    await Promise.all(videos.map(ready));
    if (run !== generation || !visible) return;
    videos.forEach(video => { if (!video.error) video.currentTime = 0; });
    await Promise.all(videos.filter(video => !video.error).map(video => video.play().catch(() => {})));
  };
  const update = () => {
    const index = Math.min(slides.length - 1, Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)));
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    position.textContent = `${index + 1} / ${slides.length}`;
    if (index !== current) { current = index; playCurrent(); }
  };
  const move = step => {
    const target = Math.max(0, Math.min(slides.length - 1, current + step));
    track.scrollTo({ left: target * track.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', update, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  update();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const shown = entries[0].isIntersecting;
      if (shown !== visible) { visible = shown; playCurrent(); }
    }, { rootMargin: '100px 0px' }).observe(carousel);
  } else { visible = true; playCurrent(); }
});
