const lazyVideos = document.querySelectorAll("video[data-src]");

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

// Native horizontal scrolling supports touch, trackpad, buttons, and arrow keys.
document.querySelectorAll('[data-reenactment-carousel]').forEach((carousel) => {
  const track = carousel.querySelector('[data-reenactment-track]');
  const slides = Array.from(track.children);
  const prev = carousel.querySelector('[data-reenactment-prev]');
  const next = carousel.querySelector('[data-reenactment-next]');
  const position = carousel.parentElement.querySelector('[data-reenactment-position]');
  const index = () => Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
  const update = () => {
    const current = index();
    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    position.textContent = `${current + 1} / ${slides.length}`;
    slides.forEach((slide, i) => slide.querySelectorAll('video').forEach((video) => {
      if (i !== current) video.pause();
    }));
  };
  const move = (step) => {
    const target = Math.max(0, Math.min(slides.length - 1, index() + step));
    track.scrollTo({ left: target * track.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', update, { passive: true });
  track.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  update();
});
