document.addEventListener("DOMContentLoaded", async () => {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const lang = urlParams.get('lang') || 'en'; // Default language

        // Always fetch translations, even for English
        const response = await fetch('/translations.json');
        if (!response.ok) return;

        const translations = await response.json();
        const langTranslations = translations[lang];
        if (!langTranslations) return;

        // Translate all elements with data-translate-key attribute
        document.querySelectorAll('[data-translate-key]').forEach(element => {
            const key = element.getAttribute('data-translate-key');
            if (langTranslations[key]) {
                element.textContent = langTranslations[key];
            }
        });
    } catch (error) {
        console.error("Error applying translations:", error);
    }
});
