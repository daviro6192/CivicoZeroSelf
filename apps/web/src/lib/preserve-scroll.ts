export function preserveScroll<T>(fn: (value: T) => void): (value: T) => void {
  return (value: T): void => {
    const y = window.scrollY;
    let attempts = 8;
    const restore = (): void => {
      if (window.scrollY !== y) {
        window.scrollTo({ top: y, left: 0, behavior: 'instant' as ScrollBehavior });
      }
      attempts -= 1;
      if (attempts > 0) {
        requestAnimationFrame(restore);
      }
    };
    fn(value);
    requestAnimationFrame(restore);
  };
}
