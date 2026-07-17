class Translator:
    """Localized translations for course names and AI feedback messages."""

    TRANSLATIONS = {
        "en": {
            "course_sewing": "Sewing",
            "course_barbing": "Barbing",
            "course_catering": "Catering",
            "feedback_good_pattern_drafting": "Good pattern drafting. Keep your seam allowance consistent.",
            "feedback_check_blade_angle": "Check your blade angle and maintain steady pressure.",
            "feedback_keep_kitchen_hygiene": "Great kitchen technique. Keep work surfaces clean.",
            "feedback_generic_check_details": "AI suggests reviewing key technique points and retrying if needed.",
        },
        "fr": {
            "course_sewing": "Couture",
            "course_barbing": "Barbier",
            "course_catering": "Restauration",
            "feedback_good_pattern_drafting": "Bonne coupe du patron. Gardez une marge de couture constante.",
            "feedback_check_blade_angle": "Vérifiez l'angle de votre lame et maintenez une pression constante.",
            "feedback_keep_kitchen_hygiene": "Bonne technique de cuisine. Gardez les surfaces de travail propres.",
            "feedback_generic_check_details": "L'IA suggère de revoir les points techniques clés et de réessayer si nécessaire.",
        },
        "es": {
            "course_sewing": "Costura",
            "course_barbing": "Barbería",
            "course_catering": "Catering",
            "feedback_good_pattern_drafting": "Buena confección de patrones. Mantén margen de costura constante.",
            "feedback_check_blade_angle": "Verifica el ángulo de la cuchilla y mantén presión constante.",
            "feedback_keep_kitchen_hygiene": "Excelente técnica de cocina. Mantén limpias las superficies.",
            "feedback_generic_check_details": "La IA sugiere revisar los puntos clave de técnica y volver a intentarlo si es necesario.",
        },
        "ha": {
            "course_sewing": "Sutura",
            "course_barbing": "Aikin gyaran gashi",
            "course_catering": "Catering",
            "feedback_good_pattern_drafting": "Kyakyawan zane na zanen samfur. Ci gaba da daidaita kusurwar dinki.",
            "feedback_check_blade_angle": "Duba kusurwar reza kuma kiyaye matsin lamba.",
            "feedback_keep_kitchen_hygiene": "Babban fasahar girki. Tsabtace saman aiki.",
            "feedback_generic_check_details": "AI na ba da shawarar duba mahimman dabaru kuma sake gwadawa idan ya cancanta.",
        },
    }

    @classmethod
    def translate(cls, key: str, lang: str = "en") -> str:
        config = cls.TRANSLATIONS.get((lang or "en").lower(), cls.TRANSLATIONS["en"])
        return config.get(key, cls.TRANSLATIONS["en"].get(key, key))
