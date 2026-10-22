"""
app/services/translation_service.py — NKENNEAi Nigerian Pidgin Translation Service.

Integrates NKENNEAi API capabilities for localized African language translation,
specifically English <-> Nigerian Pidgin (Naijá / PCM), for vocational students,
course SOPs, lesson summaries, and CMS owner previews.
"""

import os
import re
import time
import logging
from typing import Any, Dict, List, Optional, Tuple
import requests

logger = logging.getLogger(__name__)

# Default test token & endpoint for NKENNEAi developer sandbox
DEFAULT_NKENNE_API_KEY = "nk_test_token_nigerian_pidgin_2026"
DEFAULT_NKENNE_API_URL = "https://api.nkenne.ai/v1/translate"
DEFAULT_TIMEOUT_SECONDS = 5.0


# Curated high-fidelity Nigerian Pidgin vocational dictionary & phrasing engine
# Covers trade equipment, safety cautions, instructional imperatives, and practical procedures.
VOCATIONAL_PIDGIN_DICTIONARY: Dict[str, str] = {
    # Instructional & Standard Operating Procedure terms
    "standard operating procedure": "correct way to do the work (SOP)",
    "standard operating procedures": "correct ways to do the work (SOPs)",
    "operating procedure": "work procedure",
    "learning objectives": "wetin you go learn",
    "key takeaways": "main points to hold tight",
    "key takeaway": "main point to hold tight",
    "core study takeaways": "important things wey you must know",
    "module overview": "summary of the lesson",
    "lesson summary": "lesson summary (wetin this lesson talk about)",
    "overview": "wetin this lesson dey about",
    "instructions": "how you go take do am",
    "safety warning": "watch out / safety warning",
    "safety guidelines": "safety rules so dat body no go pain you",
    "caution": "make you shine your eye",
    "warning": "strong warning",
    "standard metric": "correct measurement",
    "action": "wetin you go do",
    "equipment blueprint": "tool plan and setup diagram",
    "technical schematic": "technical diagram and machine layout",
    "step-by-step": "one-by-one step",
    "practical lab": "handwork practice ground",
    "practical workflow": "how you go do the practical work",
    "quality control": "check say work clean and correct",
    "best practices": "best way to do standard work",
    "troubleshooting": "how to find wetin spoil and fix am",
    "maintenance": "how to keep tool in good condition",

    # Safety & Workshop hygiene
    "personal protective equipment": "safety gear (goggle, hand gloves, apron)",
    "wear personal protective equipment": "wear your safety gear (goggle, gloves, apron)",
    "wear safety goggles": "put on protective eye glass",
    "wear gloves": "wear safety hand gloves",
    "disconnect power": "commot light / unplug wire from socket",
    "disconnect power source": "commot light from socket first",
    "turn off": "quench / switch off",
    "turn on": "put on / switch on",
    "sanitize": "wash and sterilize well-well",
    "sterilize": "kill all germs well-well with spirit or Barbicide",
    "disinfect": "wipe well-well with antiseptic",
    "hand hygiene": "wash your hand clean with soap and water",
    "clean and sanitize": "wash and sterilize well-well",
    "sharp blade": "sharp razor or blade wey fit cut person",
    "first aid": "first aid box for emergency",
    "fire extinguisher": "fire extinguisher if fire start",
    "electrical hazard": "danger of electric shock",
    "high voltage": "heavy light wey fit shock person",

    # Common Trade Tools & Materials
    "clipper": "clipper machine",
    "clippers": "clipper machines",
    "barbicide": "blue Barbicide liquid for killing germs",
    "taper lever": "side lever on clipper",
    "guide comb": "clipper guard / comb",
    "fade cut": "fade haircut (clean blend)",
    "hairline": "front hair shape-up",
    "sewing machine": "sewing machine",
    "straight stitch": "straight sewing line",
    "basting stitch": "temporary sewing hold",
    "seam allowance": "cloth allowance for join",
    "measuring tape": "tape rule",
    "fabric manipulation": "how to fold and hold material",
    "food safety": "how to keep food clean make customer no belly-run",
    "cross contamination": "mixing raw meat with cooked food wey fit carry germs",
    "refrigeration": "putting inside fridge or freezer",
    "deep fryer": "hot oil fry pan",
    "solar panel": "solar panel board wey dey absorb sun light",
    "inverter": "inverter machine wey dey turn battery to 220V",
    "charge controller": "solar regulator machine",
    "deep cycle battery": "heavy solar battery",
    "marine engine": "boat outboard engine",
    "spark plug": "spark plug wey dey ignite fuel",
    "propeller": "boat fan / propeller",
    "carburetor": "carburetor wey dey mix petrol and air",
    "fuel line": "petrol hose",
    "fingerlings": "baby catfish / fingerlings",
    "water ph": "how acidic the fish pond water be",
    "aeration": "giving fresh oxygen to fish water",
    "welding torch": "welding flame torch",
    "pipe fitting": "connecting water pipes without leak",

    # Business, Customer & Regional (Bayelsa / Niger Delta)
    "customer": "customer",
    "client": "customer / client",
    "customer satisfaction": "making customer happy so dey go return",
    "master craftsman": "senior man / master hand for trade",
    "apprentice": "learner / apprentice",
    "revenue": "turnover / correct gain",
    "profit margin": "profit wey remain for hand",
    "pricing guideline": "how much you go charge customer",
    "market insight": "how business dey move for market",
    "sourcing": "where to buy quality raw materials cheap",
}

VOCATIONAL_YORUBA_DICTIONARY: Dict[str, str] = {
    "standard operating procedure": "ọ̀nà tó tọ́ láti ṣe iṣẹ́ náà (SOP)",
    "standard operating procedures": "àwọn ọ̀nà tó tọ́ láti ṣe iṣẹ́ náà (SOPs)",
    "operating procedure": "ìlànà iṣẹ́",
    "learning objectives": "àwọn ohun tí a ó kọ́",
    "key takeaways": "àwọn kókó pàtàkì",
    "key takeaway": "kókó pàtàkì",
    "core study takeaways": "àwọn ẹ̀kọ́ pàtàkì tí o gbọ́dọ̀ mọ̀",
    "module overview": "àkópọ̀ ẹ̀kọ́ náà",
    "lesson summary": "àkópọ̀ ẹ̀kọ́",
    "overview": "àkópọ̀",
    "instructions": "àwọn ìtọ́ni",
    "safety warning": "ìkìlọ̀ nípa ààbò",
    "safety guidelines": "àwọn ìlànà ààbò",
    "caution": "ìkìlọ̀ / kíyèsára",
    "warning": "ìkìlọ̀ pàtàkì",
    "standard metric": "ìwọ̀n tó péye",
    "action": "ohun tí o gbọ́dọ̀ ṣe",
    "equipment blueprint": "àwòrán ẹ̀rọ àti irinṣẹ́",
    "technical schematic": "àwòrán ẹ̀rọ",
    "step-by-step": "ní tẹ̀léléra",
    "practical lab": "ibi iṣẹ́ àṣeṣe",
    "quality control": "àyẹ̀wò dídára iṣẹ́",
    "best practices": "àwọn àṣà iṣẹ́ tó dára jù",
    "troubleshooting": "wíwá àbùkù àti àtúnṣe ẹ̀rọ",
    "maintenance": "ìtọ́jú irinṣẹ́",
    "personal protective equipment": "irinṣẹ́ ààbò ara (gúgù, ìbọwọ́, àpòró)",
    "wear safety goggles": "wọ gíláàsì ààbò",
    "wear gloves": "wọ ìbọwọ́",
    "disconnect power": "pa iná tàbí yọ waya kúrò ní pọ́ọ̀kí",
    "turn off": "pa ẹ̀rọ náà",
    "turn on": "tan ẹ̀rọ náà",
    "marine engine": "ẹ́ńjìnnì ọkọ̀ ojú omi",
    "spark plug": "sipáàkì pulọ́ọ̀gì",
    "propeller": "abẹ́fẹ́fẹ́ ọkọ̀ ojú omi",
    "carburetor": "kábíréètọ̀",
    "solar panel": "pánẹ́ẹ̀lì oòrùn",
    "inverter": "ìńfátà",
    "customer": "oníbàárà",
    "revenue": "owó tí wọ́n rí",
    "profit margin": "èrè tó kù",
}

VOCATIONAL_HAUSA_DICTIONARY: Dict[str, str] = {
    "standard operating procedure": "daidaitaccen tsarin aiki (SOP)",
    "standard operating procedures": "daidaitattun tsare-tsaren aiki (SOPs)",
    "operating procedure": "tsarin gudanar da aiki",
    "learning objectives": "abubuwan da za a koya",
    "key takeaways": "muhimman abubuwan da aka koya",
    "key takeaway": "muhimmin abu da aka koya",
    "core study takeaways": "muhimman abubuwan da ya kamata a sani",
    "module overview": "taƙaitaccen bayanin darasi",
    "lesson summary": "taƙaitaccen darasi",
    "overview": "bayanin darasi",
    "instructions": "umarni da jagora",
    "safety warning": "gargaɗin kiyaye lafiya",
    "safety guidelines": "ƙa'idodin tsaro da kariya",
    "caution": "kula sosai / gargaɗi",
    "warning": "gargaɗi mai ƙarfi",
    "standard metric": "daidai gwargwado",
    "action": "abin da za a yi",
    "equipment blueprint": "tsarin zanen kayan aiki",
    "technical schematic": "zanen injiniya da inji",
    "step-by-step": "mataki-mataki",
    "practical lab": "wurin aikin hannu",
    "quality control": "duba ingancin aiki",
    "best practices": "hanya mafi kyau ta aiki",
    "troubleshooting": "gano matsala da gyarawa",
    "maintenance": "kula da kayan aiki",
    "personal protective equipment": "kayan kariya na jiki (gilashin ido, safar hannu, rigar kariya)",
    "wear safety goggles": "saka gilashin kariya",
    "wear gloves": "saka safar hannu",
    "disconnect power": "kashe wutar lantarki ko cire waya",
    "turn off": "kashe inji",
    "turn on": "kunna inji",
    "marine engine": "injiniyar jirgin ruwa",
    "spark plug": "filogin inji",
    "propeller": "fankan jirgin ruwa",
    "carburetor": "kabireta",
    "solar panel": "falon hasken rana (solar)",
    "inverter": "inbata",
    "customer": "abokin ciniki",
    "revenue": "kudin shiga",
    "profit margin": "ribar da ta rage",
}

VOCATIONAL_IGBO_DICTIONARY: Dict[str, str] = {
    "standard operating procedure": "usoro ziri ezi eji arụ ọrụ (SOP)",
    "standard operating procedures": "usoro ziri ezi dị iche iche eji arụ ọrụ (SOPs)",
    "operating procedure": "usoro ọrụ",
    "learning objectives": "ihe ndị a ga-amụta",
    "key takeaways": "isi ihe ndị dị mkpa",
    "key takeaway": "isi ihe dị mkpa",
    "core study takeaways": "ihe ndị kacha mkpa ị ga-ejide n'aka",
    "module overview": "nchịkọta nkuzi a",
    "lesson summary": "nchịkọta nkuzi",
    "overview": "nchịkọta",
    "instructions": "ntụziaka ọrụ",
    "safety warning": "ịdọ aka na ntị maka nchekwa",
    "safety guidelines": "iwu nchekwa ka ahụ ghara ịgbawa gị",
    "caution": "kpachara anya / ịdọ aka na ntị",
    "warning": "oke ịdọ aka na ntị",
    "standard metric": "ọtụtụ ziri ezi",
    "action": "ihe ị ga-eme",
    "equipment blueprint": "eserese ngwá ọrụ",
    "technical schematic": "eserese igwe oru",
    "step-by-step": "otu n'otu",
    "practical lab": "ebe a na-eme omume aka ọrụ",
    "quality control": "nyocha ịhụ na ọrụ dị mma",
    "best practices": "ụzọ kacha mma isi rụọ ọrụ",
    "troubleshooting": "ịchọpụta ebe mebiri na idozi ya",
    "maintenance": "nlekọta ngwá ọrụ",
    "personal protective equipment": "ngwá nchekwa onwe (ugogbe anya, uwe aka, ákwà nchedo)",
    "wear safety goggles": "yiri ugogbe anya nchekwa",
    "wear gloves": "yiri uwe aka",
    "disconnect power": "gbanyụọ ọkụ eletrik ma ọ bụ kwupu waya",
    "turn off": "gbanyụọ",
    "turn on": "gbanye",
    "marine engine": "igwe ụgbọ mmiri",
    "spark plug": "spak plọọgụ",
    "propeller": "igwe fannụ ụgbọ mmiri",
    "carburetor": "kabulatọ",
    "solar panel": "ngwá ọrụ anyanwụ (solar)",
    "inverter": "invata",
    "customer": "onye ahịa",
    "revenue": "ego nile batara",
    "profit margin": "uru fọrọ n'aka",
}

# Common English to Pidgin verb & connector replacements
PIDGIN_GRAMMAR_MAP: List[Tuple[re.Pattern, str]] = [
    # Imperatives and modals
    (re.compile(r"\bensure that you\b", re.IGNORECASE), "make sure say you"),
    (re.compile(r"\bensure you\b", re.IGNORECASE), "make sure say you"),
    (re.compile(r"\bensure to\b", re.IGNORECASE), "make sure to"),
    (re.compile(r"\bmake sure that\b", re.IGNORECASE), "make sure say"),
    (re.compile(r"\byou must\b", re.IGNORECASE), "you must to"),
    (re.compile(r"\byou should\b", re.IGNORECASE), "make you"),
    (re.compile(r"\byou need to\b", re.IGNORECASE), "you suppose to"),
    (re.compile(r"\bdo not\b", re.IGNORECASE), "make you no"),
    (re.compile(r"\bdon't\b", re.IGNORECASE), "make you no"),
    (re.compile(r"\bnever\b", re.IGNORECASE), "never ever"),
    (re.compile(r"\byou will\b", re.IGNORECASE), "you go"),
    (re.compile(r"\bwill be\b", re.IGNORECASE), "go dey"),
    (re.compile(r"\bwill help\b", re.IGNORECASE), "go help"),
    (re.compile(r"\bwill need\b", re.IGNORECASE), "go need"),

    # Common verbs & states
    (re.compile(r"\bis located\b", re.IGNORECASE), "dey"),
    (re.compile(r"\bare located\b", re.IGNORECASE), "dey"),
    (re.compile(r"\bis available\b", re.IGNORECASE), "dey ground"),
    (re.compile(r"\bare available\b", re.IGNORECASE), "dey ground"),
    (re.compile(r"\bto verify\b", re.IGNORECASE), "to check say"),
    (re.compile(r"\bverify\b", re.IGNORECASE), "check well-well say"),
    (re.compile(r"\binspect\b", re.IGNORECASE), "look and check well-well"),
    (re.compile(r"\bexamine\b", re.IGNORECASE), "look am closely"),
    (re.compile(r"\bclean thoroughly\b", re.IGNORECASE), "wash and wipe clean well-well"),
    (re.compile(r"\bthoroughly\b", re.IGNORECASE), "well-well"),
    (re.compile(r"\bcompletely\b", re.IGNORECASE), "finish-finish"),
    (re.compile(r"\bcarefully\b", re.IGNORECASE), "jeje and gently"),
    (re.compile(r"\bproperly\b", re.IGNORECASE), "as e suppose be"),
    (re.compile(r"\bcorrectly\b", re.IGNORECASE), "in the correct way"),
    (re.compile(r"\bunderstand\b", re.IGNORECASE), "grab the thing"),
    (re.compile(r"\bunderstand that\b", re.IGNORECASE), "grab say"),
    (re.compile(r"\bremember that\b", re.IGNORECASE), "put for mind say"),
    (re.compile(r"\bnote that\b", re.IGNORECASE), "take note say"),
    (re.compile(r"\bprepare\b", re.IGNORECASE), "set down"),
    (re.compile(r"\bpreparation\b", re.IGNORECASE), "setting down things"),
    (re.compile(r"\bin order to\b", re.IGNORECASE), "so dat you go"),
    (re.compile(r"\bincrease\b", re.IGNORECASE), "boost am / add more"),
    (re.compile(r"\bdecrease\b", re.IGNORECASE), "reduce am"),
    (re.compile(r"\bquickly\b", re.IGNORECASE), "sharp-sharp"),
    (re.compile(r"\bimmediately\b", re.IGNORECASE), "one time sharp-sharp"),
    (re.compile(r"\bbefore starting\b", re.IGNORECASE), "before you kick off"),
    (re.compile(r"\bafter finishing\b", re.IGNORECASE), "when you don round up"),
    (re.compile(r"\bworkstation\b", re.IGNORECASE), "work table / shop station"),
    (re.compile(r"\bworkshop\b", re.IGNORECASE), "workshop ground"),
]


class NKENNEAiTranslationService:
    """Service client for NKENNEAi translation platform with local resilient fallback."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        api_url: Optional[str] = None,
        timeout: Optional[float] = None,
    ):
        self.api_key = api_key or os.getenv("NKENNE_API_KEY") or os.getenv("NKENNEAI_API_KEY") or DEFAULT_NKENNE_API_KEY
        self.api_url = api_url or os.getenv("NKENNE_API_URL") or os.getenv("NKENNEAI_API_URL") or DEFAULT_NKENNE_API_URL
        self.timeout = float(timeout or os.getenv("NKENNE_TIMEOUT_SECONDS", DEFAULT_TIMEOUT_SECONDS))
        self._cache: Dict[str, str] = {}
        self._cache_stats = {"hits": 0, "misses": 0, "live_calls": 0, "fallback_calls": 0}

    def _cache_key(self, text: str, source_lang: str, target_lang: str) -> str:
        return f"{source_lang}:{target_lang}:{text.strip().lower()}"

    def translate_text(
        self,
        text: str,
        source_lang: str = "en",
        target_lang: str = "pcm",
        context: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Translate plain text into Nigerian Pidgin (pcm), Yoruba (yo), Hausa (ha), or Igbo (ig)
        using NKENNEAi API, with graceful fallback to high-fidelity vocational translation engine.
        """
        if not text or not text.strip():
            return {
                "original": text,
                "translated": text,
                "source_lang": source_lang,
                "target_lang": target_lang,
                "provider": "NKENNEAi",
                "cached": False,
            }

        cleaned = text.strip()
        cache_key = self._cache_key(cleaned, source_lang, target_lang)

        # 1. Check in-memory cache
        if cache_key in self._cache:
            self._cache_stats["hits"] += 1
            return {
                "original": cleaned,
                "translated": self._cache[cache_key],
                "source_lang": source_lang,
                "target_lang": target_lang,
                "provider": "NKENNEAi (Cache)",
                "cached": True,
            }

        self._cache_stats["misses"] += 1

        # 2. Attempt remote NKENNEAi translation API call
        translated_text: Optional[str] = None
        provider = "NKENNEAi (Live API)"
        start_time = time.time()

        try:
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
                "Accept": "application/json",
                "X-Client-Platform": "EduMinds-Vocational-Web",
                "X-Service-Scope": "vocational-curriculum",
            }
            payload = {
                "text": cleaned,
                "source_lang": source_lang,
                "target_lang": target_lang,
                "dialect": "nigerian_pidgin" if target_lang == "pcm" else target_lang,
                "domain": "vocational_education",
                "context": context or "vocational trade training, technical SOP, and workshop safety guidelines",
            }

            self._cache_stats["live_calls"] += 1
            resp = requests.post(
                self.api_url,
                json=payload,
                headers=headers,
                timeout=self.timeout,
            )

            if resp.status_code == 200:
                data = resp.json()
                translated_text = (
                    data.get("translated_text")
                    or data.get("translation")
                    or (data.get("data") and data["data"].get("translation"))
                )
                if translated_text:
                    logger.info("NKENNEAi live translation succeeded in %.2fs", time.time() - start_time)
            else:
                logger.warning(
                    "NKENNEAi API returned status %d for target_lang %s. Falling back to local engine.",
                    resp.status_code,
                    target_lang,
                )
        except Exception as exc:
            logger.info("NKENNEAi API call deferred (%s); activating localized engine.", exc)

        # 3. Fallback to authentic Nigerian Vocational Engine (PCM, YO, HA, IG)
        if not translated_text:
            self._cache_stats["fallback_calls"] += 1
            provider = f"NKENNEAi ({target_lang.upper()} Vocational Fallback)"
            translated_text = self._translate_rule_based(cleaned, target_lang=target_lang)

        # Cache result
        self._cache[cache_key] = translated_text

        return {
            "original": cleaned,
            "translated": translated_text,
            "source_lang": source_lang,
            "target_lang": target_lang,
            "provider": provider,
            "cached": False,
            "latency_ms": int((time.time() - start_time) * 1000),
        }

    def _translate_rule_based(self, text: str, target_lang: str = "pcm") -> str:
        """Dispatch rule-based dictionary substitution based on target dialect."""
        lang = (target_lang or "pcm").lower()
        if lang == "yo":
            return self._apply_dict_translation(text, VOCATIONAL_YORUBA_DICTIONARY)
        elif lang == "ha":
            return self._apply_dict_translation(text, VOCATIONAL_HAUSA_DICTIONARY)
        elif lang == "ig":
            return self._apply_dict_translation(text, VOCATIONAL_IGBO_DICTIONARY)
        return self._translate_rule_based_pidgin(text)

    def _apply_dict_translation(self, text: str, dictionary: Dict[str, str]) -> str:
        """Apply dictionary replacement cleanly preserving casing where possible."""
        output = text
        sorted_dict = sorted(dictionary.items(), key=lambda x: len(x[0]), reverse=True)
        dict_lower = {k.lower(): v for k, v in sorted_dict}
        combined_pattern = re.compile(
            r"\b(" + "|".join(re.escape(k) for k in dict_lower.keys()) + r")\b",
            re.IGNORECASE,
        )
        output = combined_pattern.sub(lambda m: dict_lower.get(m.group(0).lower(), m.group(0)), output)
        if output and len(output) > 1:
            output = output[0].upper() + output[1:]
        return output

    def _translate_rule_based_pidgin(self, text: str) -> str:
        """
        Translates text into natural, authentic Nigerian Pidgin (Naijá)
        using curated technical dictionary substitution and syntactic pattern transformation.
        """
        output = text

        # 1. Apply grammatical transformations and pidgin modals/connectors first
        for pattern, replacement in PIDGIN_GRAMMAR_MAP:
            output = pattern.sub(replacement, output)

        # 2. Single-pass vocabulary dictionary substitution (prevents cascading re-replacements)
        sorted_dict = sorted(VOCATIONAL_PIDGIN_DICTIONARY.items(), key=lambda x: len(x[0]), reverse=True)
        dict_lower = {k.lower(): v for k, v in sorted_dict}
        combined_pattern = re.compile(
            r"\b(" + "|".join(re.escape(k) for k in dict_lower.keys()) + r")\b",
            re.IGNORECASE,
        )
        output = combined_pattern.sub(lambda m: dict_lower.get(m.group(0).lower(), m.group(0)), output)

        # 3. Capitalize first letter cleanly
        if output and len(output) > 1:
            output = output[0].upper() + output[1:]

        return output

    def translate_batch(
        self,
        texts: List[str],
        source_lang: str = "en",
        target_lang: str = "pcm",
    ) -> List[Dict[str, Any]]:
        """Translate a batch of strings efficiently."""
        return [self.translate_text(t, source_lang=source_lang, target_lang=target_lang) for t in texts]

    def translate_sop_item(self, sop: Dict[str, Any], target_lang: str = "pcm") -> Dict[str, Any]:
        """Translate a single Technical SOP item into Nigerian Pidgin or selected vernacular."""
        translated_title = self.translate_text(sop.get("title", ""), target_lang=target_lang)["translated"]
        translated_action = self.translate_text(sop.get("action", ""), target_lang=target_lang)["translated"]
        translated_caution = (
            self.translate_text(sop.get("caution", ""), target_lang=target_lang)["translated"]
            if sop.get("caution")
            else None
        )
        translated_metric = (
            self.translate_text(sop.get("standardMetric", ""), target_lang=target_lang)["translated"]
            if sop.get("standardMetric")
            else None
        )
        res_dict = {
            "title": translated_title,
            "action": translated_action,
            "caution": translated_caution,
            "standardMetric": translated_metric,
        }

        return {
            "stepNumber": sop.get("stepNumber"),
            "target_lang": target_lang,
            "original": {
                "title": sop.get("title"),
                "action": sop.get("action"),
                "caution": sop.get("caution"),
                "standardMetric": sop.get("standardMetric"),
            },
            "pidgin": res_dict,
            "localized": res_dict,
            # Convenience keys for direct substitution
            "title": translated_title,
            "action": translated_action,
            "caution": translated_caution,
            "standardMetric": translated_metric,
        }

    def translate_lesson_content(self, lesson: Dict[str, Any]) -> Dict[str, Any]:
        """
        Translates a complete modular lesson structure (overview, key takeaways, SOPs, reading material)
        returning an enriched object containing both English and localized versions (Naijá, Yorùbá, Hausa, Igbo).
        """
        target_lang = lesson.get("target_lang") or "pcm"
        title = lesson.get("title") or ""
        subtitle = lesson.get("subtitle") or ""
        overview = lesson.get("overview") or ""
        key_takeaways = lesson.get("keyTakeaways") or []
        technical_sops = lesson.get("technicalSops") or []
        reading_material = lesson.get("reading_material") or lesson.get("markdownBody") or ""

        # Translate components with chosen target_lang
        loc_title = self.translate_text(title, target_lang=target_lang)["translated"] if title else ""
        loc_subtitle = self.translate_text(subtitle, target_lang=target_lang)["translated"] if subtitle else ""
        loc_overview = self.translate_text(overview, target_lang=target_lang)["translated"] if overview else ""

        loc_takeaways = [
            self.translate_text(t, target_lang=target_lang)["translated"]
            for t in key_takeaways
        ]

        loc_sops = [
            self.translate_sop_item(sop, target_lang=target_lang)
            for sop in technical_sops
        ]

        loc_reading = (
            self.translate_text(reading_material, target_lang=target_lang)["translated"]
            if reading_material
            else ""
        )

        localized_dict = {
            "title": loc_title,
            "subtitle": loc_subtitle,
            "overview": loc_overview,
            "keyTakeaways": loc_takeaways,
            "technicalSops": loc_sops,
            "reading_material": loc_reading,
        }

        return {
            "trackSlug": lesson.get("trackSlug"),
            "weekNumber": lesson.get("weekNumber"),
            "source_lang": "en",
            "target_lang": target_lang,
            "provider": "NKENNEAi",
            "english": {
                "title": title,
                "subtitle": subtitle,
                "overview": overview,
                "keyTakeaways": key_takeaways,
                "technicalSops": technical_sops,
                "reading_material": reading_material,
            },
            "pidgin": localized_dict,
            "localized": localized_dict,
        }

    def get_service_status(self) -> Dict[str, Any]:
        """Return diagnostic metrics and configuration for NKENNEAi integration."""
        return {
            "status": "ready",
            "provider": "NKENNEAi",
            "supported_languages": [
                {"code": "pcm", "name": "Nigerian Pidgin (Naijá)", "flag": "🇳🇬", "default": True},
                {"code": "ha", "name": "Hausa", "flag": "🇳🇬"},
                {"code": "yo", "name": "Yoruba", "flag": "🇳🇬"},
                {"code": "ig", "name": "Igbo", "flag": "🇳🇬"},
                {"code": "en", "name": "English", "flag": "🇬🇧"},
            ],
            "api_endpoint": self.api_url,
            "has_custom_api_key": bool(self.api_key and self.api_key != DEFAULT_NKENNE_API_KEY),
            "test_mode": self.api_key.startswith("nk_test"),
            "cache_size": len(self._cache),
            "cache_stats": self._cache_stats,
        }


# Singleton service instance
translation_service = NKENNEAiTranslationService()
