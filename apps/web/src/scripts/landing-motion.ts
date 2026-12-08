const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
const items = Array.from(
  document.querySelectorAll<HTMLElement>(
    '.section-heading, .feature-card, .operation-card, .api-grid, .enterprise-grid article, .closing-inner',
  ),
)

if (!preference.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          continue
        }

        const element = entry.target as HTMLElement

        observer.unobserve(element)
        element.classList.remove('reveal-pending')

        if (preference.matches) {
          continue
        }

        const index = Array.from(element.parentElement?.children ?? []).indexOf(
          element,
        )

        element.animate(
          [
            { opacity: 0, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 650,
            delay: Math.max(0, index % 3) * 65,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'backwards',
          },
        )
      }
    },
    { threshold: 0.08 },
  )

  for (const item of items) {
    if (item.getBoundingClientRect().top < window.innerHeight) {
      continue
    }

    item.classList.add('reveal-pending')
    observer.observe(item)
  }

  preference.addEventListener('change', () => {
    if (!preference.matches) {
      return
    }

    observer.disconnect()

    for (const item of items) {
      item.classList.remove('reveal-pending')

      for (const animation of item.getAnimations()) {
        animation.cancel()
      }
    }
  })
}
