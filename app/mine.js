/* My supplements: daily schedule (when to take each one), combination check, reminders and the
   Android home-screen widget. Everything stays on the device (localStorage); nothing is sent anywhere. */
(() => {
  "use strict";
  const KEY = "vc:mine";
  const SLOTS = ["wake", "breakfast", "lunch", "dinner", "bed"];
  const DEF_TIMES = {wake: "07:30", breakfast: "08:00", lunch: "14:00", dinner: "20:00", bed: "22:30"};

  /* ---------- when to take it: preferred slots (first = best) and a note ---------- */
  const T = {};
  const set = (ids, slots, note) => ids.split(" ").forEach(id => T[id] = [slots.split(" "), note]);
  set("vitd vitdhigh vitk2d3 k2 k1", "lunch breakfast", "fat");
  set("vita vite lutein betacarotene astaxanthin lycopene tocotrienols resveratrol hydroxytyrosol bacopa", "lunch dinner", "fat");
  set("omega3 omega3high krill algaloil codliver flaxoil coq10 curcumin", "lunch dinner", "fat");
  set("mg", "dinner bed", "food");
  set("magnesiumglycinate", "bed dinner", "any");
  set("zma", "bed", "empty");
  set("zn copper chromium cinnamon potassium glucosamine chondroitin msm sterols beefliver enzymes betainehcl lactase berberine", "lunch dinner", "food");
  set("fe iron_ferric ironpregnancy", "wake bed lunch", "empty");
  set("ca", "dinner lunch", "food");
  set("calciumcitrate", "dinner lunch", "any");
  set("b12 bcomplex b1 b2 b5 b6 benfotiamine alcar carnitine tyrosine alphagpc", "breakfast wake", "morning");
  set("b9 methylfolate biotin inositol vitc", "breakfast lunch", "any");
  set("b3 garlicext redyeastrice ashwa", "dinner lunch", "food");
  set("multivit prenatal iod se boron quercetin ginkgo egcg rosehip saffron stjohns zinccarnosine", "breakfast lunch", "food");
  set("probio lgg sboulardii probioticskids akkermansia colostrum mastic lysine", "wake bed", "empty");
  set("nac ala glutathione same serrapeptase", "wake breakfast", "empty");
  set("nattokinase", "bed wake", "empty");
  set("melatonin melatoninkids glycine gaba tryptophan valerian passionflower chamomile lemonbalm apigenin mullein theanine taurine kava", "bed dinner", "bed");
  set("rhodiola ginseng caffeine maca tongkatali", "wake breakfast", "nolate");
  set("psyllium inulin glucomannan", "lunch dinner", "water");
  set("creatine whey plantprotein collagen bcaa citrulline betaalanine hmb hyaluronic spirulina chlorella pqq nmn spermidine fisetin sulforaphane lionsmane hibiscus seamoss shilajit chlorophyll bilberry nettle silicon dhea tribulus elderberry echinacea", "breakfast lunch", "any");
  set("cranberry dmannose", "bed breakfast", "water");
  set("electrolytes", "breakfast lunch", "water");
  const timing = id => T[id] || [["breakfast", "lunch"], "food"];

  /* ---------- medicines the user can add ---------- */
  const MEDS = ["levo", "anticoag", "ssri", "statin", "ppi", "metformin", "ocp", "diuretics", "steroids"];
  const MED_SLOT = {levo: ["wake", "levo"], ppi: ["wake", "ppi"]};   // only these are placed on the schedule

  /* ---------- groups and rules ---------- */
  const G = {
    IRON: "fe iron_ferric ironpregnancy", CALC: "ca calciumcitrate", MAG: "mg magnesiumglycinate zma", ZINC: "zn zma",
    FIBER: "psyllium glucomannan", BLEED: "omega3 omega3high krill vite ginkgo garlicext curcumin nattokinase serrapeptase grapeseed",
    KVIT: "k2 vitk2d3 k1", SERO: "stjohns tryptophan same", GLU: "berberine chromium cinnamon",
    IOD: "iod seamoss iodinekelp", SED: "melatonin valerian kava passionflower lemonbalm ashwa gaba",
    STIM: "caffeine egcg yohimbine greencoffee ginseng dmaa", VITA: "vita codliver beefliver multivit prenatal",
    MULTI: "multivit prenatal", D: "vitd vitdhigh vitk2d3"
  };
  const inG = (g, id) => g === "*" || (G[g] ? G[g].split(" ").includes(id) : g === id);
  // spacing: [stays, moves, hours]  (the second one is moved to another time if they are too close)
  const SPACE = [["med:levo", "IRON", 4], ["med:levo", "CALC", 4], ["med:levo", "MAG", 4], ["med:levo", "ZINC", 4], ["med:levo", "MULTI", 4],
    ["med:levo", "caffeine", 1], ["med:levo", "FIBER", 4], ["IRON", "CALC", 2], ["IRON", "ZINC", 2], ["IRON", "MAG", 2], ["IRON", "caffeine", 1],
    ["CALC", "ZINC", 2], ["ZINC", "copper", 2], ["*", "FIBER", 2]];
  // warnings: [a, b, level, code]  level: 3 danger, 2 caution, 1 info
  const WARN = [["med:anticoag", "BLEED", 3, "bleed"], ["med:anticoag", "KVIT", 3, "vitk"], ["med:anticoag", "stjohns", 3, "stj_meds"],
    ["med:ssri", "SERO", 3, "sero"], ["med:ocp", "stjohns", 3, "stj_ocp"], ["med:statin", "redyeastrice", 3, "ryr"],
    ["med:statin", "coq10", 1, "coq10_statin"], ["med:diuretics", "potassium", 3, "potassium"], ["med:metformin", "b12", 1, "b12_metformin"],
    ["med:metformin", "GLU", 2, "glucose"], ["med:ppi", "b12", 1, "ppi_abs"], ["med:ppi", "MAG", 1, "ppi_abs"], ["med:ppi", "IRON", 1, "ppi_abs"],
    ["med:levo", "biotin", 2, "biotin_test"], ["med:levo", "ashwa", 2, "ashwa_thyroid"], ["med:levo", "IOD", 2, "iodine_thyroid"],
    ["med:steroids", "CALC", 1, "steroid_bone"], ["med:steroids", "vitd", 1, "steroid_bone"]];
  // too many of one kind together: [group, min, level, code]
  const MANY = [["BLEED", 3, 2, "bleed_many"], ["SED", 3, 2, "sedation"], ["STIM", 2, 2, "stim"], ["VITA", 2, 2, "vita_many"], ["D", 2, 2, "dup"], ["MULTI", 2, 2, "dup"]];

  /* ---------- texts ---------- */
  const TX = {
    el: {
      title: "Τα συμπληρώματά μου", intro: "Προσθέστε ό,τι παίρνετε, και φάρμακα, για να δείτε πότε να το παίρνετε και αν ταιριάζουν μεταξύ τους. Μένουν μόνο στη συσκευή σας.",
      addPh: "Πρόσθεσε συμπλήρωμα ή φάρμακο…", med: "Φάρμακο", sched: "Πρόγραμμα ημέρας", warns: "Συνδυασμοί",
      empty: "Δεν έχετε προσθέσει τίποτα ακόμα. Γράψτε π.χ. «D3» ή «μαγνήσιο».", remind: "Υπενθυμίσεις", remindOn: "Ειδοποίηση στην ώρα κάθε δόσης",
      remindWeb: "Οι υπενθυμίσεις και το widget λειτουργούν στην εφαρμογή Android.", remindDenied: "Δεν δόθηκε άδεια για ειδοποιήσεις. Ενεργοποιήστε την από τις Ρυθμίσεις του κινητού.",
      times: "Οι ώρες σας", widget: "Widget: πατήστε παρατεταμένα σε κενό σημείο της αρχικής οθόνης → Widgets → Πυξίδα Βιταμινών.",
      disclaimer: "Γενικές οδηγίες. Ακολουθήστε πάντα τις οδηγίες του γιατρού και της συσκευασίας.",
      add: "+ Στα συμπληρώματά μου", added: "✓ Στα συμπληρώματά μου · αφαίρεση",
      check: "Έλεγχος συνδυασμού", checkIntro: "Διαλέξτε 2 ή περισσότερα για να δείτε αν ταιριάζουν, χωρίς να τα αποθηκεύσετε.",
      checkPh: "Πρόσθεσε στον έλεγχο…", useMine: "Βάλε τα δικά μου", clear: "Καθαρισμός", remove: "Αφαίρεση",
      none: "Δεν βρέθηκαν γνωστές αλληλεπιδράσεις. Ελέγχονται οι πιο συχνοί συνδυασμοί, όχι όλοι.",
      next: "Επόμενη δόση", wEmpty: "Προσθέστε συμπληρώματα στην εφαρμογή", tomorrow: "αύριο", notif: "Ώρα για",
      slot: {wake: "Με το ξύπνημα, νηστικός", breakfast: "Με το πρωινό", lunch: "Με το μεσημεριανό", dinner: "Με το βραδινό", bed: "Πριν τον ύπνο"},
      note: {empty: "νηστικός, 30 λεπτά πριν το φαγητό", food: "με φαγητό", fat: "με γεύμα που έχει λιπαρά", water: "με ένα μεγάλο ποτήρι νερό",
        morning: "το πρωί, μπορεί να δώσει ενέργεια", bed: "30–60 λεπτά πριν τον ύπνο", nolate: "όχι μετά τις 2 το μεσημέρι", any: "οποιαδήποτε ώρα, σταθερά",
        levo: "νηστικός, 30–60 λεπτά πριν το φαγητό και τον καφέ", ppi: "30 λεπτά πριν το πρωινό"},
      meds: {levo: "Θυροξίνη (T4)", anticoag: "Αντιπηκτικό (π.χ. Sintrom, Xarelto)", ssri: "Αντικαταθλιπτικό (SSRI/SNRI)", statin: "Στατίνη",
        ppi: "Αντιόξινο (π.χ. ομεπραζόλη)", metformin: "Μετφορμίνη", ocp: "Αντισυλληπτικό χάπι", diuretics: "Διουρητικό", steroids: "Κορτιζόνη (μακροχρόνια)"},
      msg: {
        space: "Κρατήστε {h} ώρες απόσταση ανάμεσα σε {a} και {b}: μειώνουν ο ένας την απορρόφηση του άλλου.",
        moved: "{b}: μπήκε «{slot}», για να απέχει από {a}.",
        cant: "Δεν βρέθηκε ώρα με αρκετή απόσταση για {a} και {b}. Αλλάξτε τις ώρες σας ή ρωτήστε τον φαρμακοποιό.",
        bleed: "Κίνδυνος αιμορραγίας: {b} μαζί με {a}. Μόνο με έγκριση γιατρού.",
        vitk: "Η βιταμίνη K ({b}) επηρεάζει τα αντιπηκτικά τύπου Sintrom. Μόνο με γιατρό και σε σταθερή δόση.",
        stj_meds: "Το υπερικό αλλάζει τη δράση πολλών φαρμάκων, μεταξύ τους και του {a}. Μόνο με γιατρό.",
        sero: "Κίνδυνος σεροτονινικού συνδρόμου: {b} με {a}. Μην τα συνδυάσετε χωρίς γιατρό.",
        stj_ocp: "Το υπερικό μειώνει την αποτελεσματικότητα του αντισυλληπτικού.",
        ryr: "Το κόκκινο ρύζι μαγιάς περιέχει φυσική στατίνη: μαζί με στατίνη είναι διπλή δόση.",
        coq10_statin: "Το Q10 συζητιέται για τους μυϊκούς πόνους από στατίνες. Τα δεδομένα είναι μικτά.",
        potassium: "Κάλιο με διουρητικό: με ορισμένα διουρητικά το κάλιο ανεβαίνει επικίνδυνα. Μόνο με γιατρό.",
        b12_metformin: "Καλή επιλογή: η μετφορμίνη ρίχνει τη B12. Μετράτε τη B12 μία φορά τον χρόνο.",
        glucose: "{b}: μπορεί να ρίξει το σάκχαρο. Μαζί με {a}, προσοχή για υπογλυκαιμία.",
        ppi_abs: "Τα αντιόξινα μειώνουν την απορρόφηση B12, μαγνησίου και σιδήρου. Καλό είναι να μετράτε τα επίπεδα.",
        biotin_test: "Η βιοτίνη αλλοιώνει τις εξετάσεις θυρεοειδούς: σταματήστε τη 2–3 ημέρες πριν.",
        ashwa_thyroid: "Η ashwagandha μπορεί να ανεβάσει τις θυρεοειδικές ορμόνες. Ελέγξτε την TSH με τον γιατρό.",
        iodine_thyroid: "{b}: πολύ ιώδιο μπορεί να διαταράξει τον θυρεοειδή. Ρωτήστε τον ενδοκρινολόγο.",
        steroid_bone: "Καλή επιλογή: η μακροχρόνια κορτιζόνη αδυνατίζει τα οστά.",
        bleed_many: "Πολλά συμπληρώματα που «αραιώνουν» το αίμα μαζί ({list}). Προσοχή πριν από χειρουργείο ή οδοντίατρο.",
        sedation: "Πολλά ηρεμιστικά μαζί ({list}): μπορεί να φέρουν υπνηλία. Όχι οδήγηση αν νυστάζετε.",
        stim: "Πολλά διεγερτικά μαζί ({list}): ταχυκαρδία και αϋπνία.",
        vita_many: "Βιταμίνη Α από πολλές πηγές ({list}): κίνδυνος υπερδοσολογίας, ιδίως στην εγκυμοσύνη.",
        dup: "Διπλή δόση: {list} περιέχουν το ίδιο συστατικό.",
        fiber: "{a}: παίρνεται με 2 ώρες απόσταση από φάρμακα και άλλα συμπληρώματα, γιατί μειώνει την απορρόφησή τους."}
    },
    en: {
      title: "My supplements", intro: "Add what you take, including medicines, to see when to take each one and whether they go together. Stored only on your device.",
      addPh: "Add a supplement or medicine…", med: "Medicine", sched: "Daily schedule", warns: "Combinations",
      empty: "Nothing added yet. Type e.g. “D3” or “magnesium”.", remind: "Reminders", remindOn: "Notify me at each dose time",
      remindWeb: "Reminders and the widget work in the Android app.", remindDenied: "Notification permission was not given. Turn it on in your phone's Settings.",
      times: "Your times", widget: "Widget: long-press an empty spot on your home screen → Widgets → Vitamin Compass.",
      disclaimer: "General guidance. Always follow your doctor's advice and the package instructions.",
      add: "+ Add to my supplements", added: "✓ In my supplements · remove",
      check: "Combination check", checkIntro: "Pick 2 or more to see whether they go together, without saving them.",
      checkPh: "Add to the check…", useMine: "Use my list", clear: "Clear", remove: "Remove",
      none: "No known interactions found. The most common combinations are checked, not all of them.",
      next: "Next dose", wEmpty: "Add supplements in the app", tomorrow: "tomorrow", notif: "Time for",
      slot: {wake: "On waking, empty stomach", breakfast: "With breakfast", lunch: "With lunch", dinner: "With dinner", bed: "Before bed"},
      note: {empty: "on an empty stomach, 30 minutes before food", food: "with food", fat: "with a meal that contains fat", water: "with a full glass of water",
        morning: "in the morning, may give energy", bed: "30–60 minutes before bed", nolate: "not after 2 pm", any: "any time, consistently",
        levo: "empty stomach, 30–60 minutes before food and coffee", ppi: "30 minutes before breakfast"},
      meds: {levo: "Levothyroxine (T4)", anticoag: "Anticoagulant (e.g. warfarin)", ssri: "Antidepressant (SSRI/SNRI)", statin: "Statin",
        ppi: "Antacid (e.g. omeprazole)", metformin: "Metformin", ocp: "Contraceptive pill", diuretics: "Diuretic", steroids: "Long-term steroids"},
      msg: {
        space: "Keep {h} hours between {a} and {b}: they reduce each other's absorption.",
        moved: "{b}: placed at “{slot}” to stay apart from {a}.",
        cant: "Couldn't find a time far enough apart for {a} and {b}. Change your times or ask your pharmacist.",
        bleed: "Bleeding risk: {b} together with {a}. Only with your doctor's approval.",
        vitk: "Vitamin K ({b}) affects warfarin-type anticoagulants. Only with your doctor, at a steady dose.",
        stj_meds: "St John's wort changes how many medicines work, including {a}. Only with your doctor.",
        sero: "Risk of serotonin syndrome: {b} with {a}. Don't combine without your doctor.",
        stj_ocp: "St John's wort makes the contraceptive pill less effective.",
        ryr: "Red yeast rice contains a natural statin: with a statin it is a double dose.",
        coq10_statin: "Q10 is discussed for statin muscle pain. The evidence is mixed.",
        potassium: "Potassium with a diuretic: with some diuretics potassium can rise dangerously. Only with your doctor.",
        b12_metformin: "Good choice: metformin lowers B12. Check your B12 once a year.",
        glucose: "{b} can lower blood sugar. With {a}, watch for hypoglycaemia.",
        ppi_abs: "Antacids reduce absorption of B12, magnesium and iron. It's worth having your levels checked.",
        biotin_test: "Biotin distorts thyroid tests: stop it 2–3 days before.",
        ashwa_thyroid: "Ashwagandha can raise thyroid hormones. Check your TSH with your doctor.",
        iodine_thyroid: "{b}: too much iodine can upset the thyroid. Ask your endocrinologist.",
        steroid_bone: "Good choice: long-term steroids weaken the bones.",
        bleed_many: "Several blood-thinning supplements together ({list}). Take care before surgery or dental work.",
        sedation: "Several calming supplements together ({list}) may cause drowsiness. Don't drive if sleepy.",
        stim: "Several stimulants together ({list}): racing heart and insomnia.",
        vita_many: "Vitamin A from several sources ({list}): risk of overdose, especially in pregnancy.",
        dup: "Double dose: {list} contain the same ingredient.",
        fiber: "{a}: take it 2 hours apart from medicines and other supplements, because it reduces their absorption."}
    },
    de: {
      title: "Meine Präparate", intro: "Tragen Sie ein, was Sie nehmen, auch Medikamente, und sehen Sie, wann Sie es nehmen sollten und ob es zusammenpasst. Bleibt nur auf Ihrem Gerät.",
      addPh: "Präparat oder Medikament hinzufügen…", med: "Medikament", sched: "Tagesplan", warns: "Kombinationen",
      empty: "Noch nichts eingetragen. Tippen Sie z. B. „D3“ oder „Magnesium“.", remind: "Erinnerungen", remindOn: "Zu jeder Einnahmezeit benachrichtigen",
      remindWeb: "Erinnerungen und das Widget funktionieren in der Android-App.", remindDenied: "Keine Berechtigung für Benachrichtigungen. Bitte in den Einstellungen des Handys aktivieren.",
      times: "Ihre Uhrzeiten", widget: "Widget: lange auf eine freie Stelle des Startbildschirms drücken → Widgets → Vitamin-Kompass.",
      disclaimer: "Allgemeine Hinweise. Folgen Sie immer den Anweisungen Ihres Arztes und der Packungsbeilage.",
      add: "+ Zu meinen Präparaten", added: "✓ In meinen Präparaten · entfernen",
      check: "Kombinations-Check", checkIntro: "Wählen Sie 2 oder mehr aus, um zu sehen, ob sie zusammenpassen, ohne sie zu speichern.",
      checkPh: "Zum Check hinzufügen…", useMine: "Meine Liste nehmen", clear: "Leeren", remove: "Entfernen",
      none: "Keine bekannten Wechselwirkungen gefunden. Geprüft werden die häufigsten Kombinationen, nicht alle.",
      next: "Nächste Dosis", wEmpty: "Präparate in der App hinzufügen", tomorrow: "morgen", notif: "Zeit für",
      slot: {wake: "Nach dem Aufstehen, nüchtern", breakfast: "Zum Frühstück", lunch: "Zum Mittagessen", dinner: "Zum Abendessen", bed: "Vor dem Schlafen"},
      note: {empty: "nüchtern, 30 Minuten vor dem Essen", food: "zum Essen", fat: "zu einer fetthaltigen Mahlzeit", water: "mit einem großen Glas Wasser",
        morning: "morgens, kann munter machen", bed: "30–60 Minuten vor dem Schlafen", nolate: "nicht nach 14 Uhr", any: "jederzeit, aber regelmäßig",
        levo: "nüchtern, 30–60 Minuten vor Essen und Kaffee", ppi: "30 Minuten vor dem Frühstück"},
      meds: {levo: "L-Thyroxin (T4)", anticoag: "Gerinnungshemmer (z. B. Marcumar)", ssri: "Antidepressivum (SSRI/SNRI)", statin: "Statin",
        ppi: "Magensäureblocker (z. B. Omeprazol)", metformin: "Metformin", ocp: "Antibabypille", diuretics: "Diuretikum", steroids: "Kortison (langfristig)"},
      msg: {
        space: "{h} Stunden Abstand zwischen {a} und {b}: sie verringern gegenseitig ihre Aufnahme.",
        moved: "{b}: auf „{slot}“ gelegt, um Abstand zu {a} zu halten.",
        cant: "Keine Zeit mit genug Abstand für {a} und {b} gefunden. Ändern Sie Ihre Uhrzeiten oder fragen Sie in der Apotheke.",
        bleed: "Blutungsrisiko: {b} zusammen mit {a}. Nur mit ärztlicher Zustimmung.",
        vitk: "Vitamin K ({b}) beeinflusst Gerinnungshemmer wie Marcumar. Nur mit Arzt und in gleichbleibender Dosis.",
        stj_meds: "Johanniskraut verändert die Wirkung vieler Medikamente, auch von {a}. Nur mit Arzt.",
        sero: "Gefahr eines Serotoninsyndroms: {b} mit {a}. Nicht ohne Arzt kombinieren.",
        stj_ocp: "Johanniskraut schwächt die Wirkung der Pille ab.",
        ryr: "Rotschimmelreis enthält ein natürliches Statin: zusammen mit einem Statin eine doppelte Dosis.",
        coq10_statin: "Q10 wird bei Muskelschmerzen durch Statine diskutiert. Die Datenlage ist gemischt.",
        potassium: "Kalium mit Diuretikum: bei manchen Diuretika kann Kalium gefährlich steigen. Nur mit Arzt.",
        b12_metformin: "Gute Wahl: Metformin senkt B12. B12 einmal im Jahr messen.",
        glucose: "{b} kann den Blutzucker senken. Mit {a} auf Unterzuckerung achten.",
        ppi_abs: "Magensäureblocker verringern die Aufnahme von B12, Magnesium und Eisen. Werte kontrollieren lassen.",
        biotin_test: "Biotin verfälscht Schilddrüsenwerte: 2–3 Tage vorher absetzen.",
        ashwa_thyroid: "Ashwagandha kann Schilddrüsenhormone erhöhen. TSH mit dem Arzt kontrollieren.",
        iodine_thyroid: "{b}: zu viel Jod kann die Schilddrüse stören. Fragen Sie Ihren Endokrinologen.",
        steroid_bone: "Gute Wahl: Kortison schwächt langfristig die Knochen.",
        bleed_many: "Mehrere blutverdünnende Präparate zusammen ({list}). Vorsicht vor Operationen oder Zahnarzt.",
        sedation: "Mehrere beruhigende Präparate zusammen ({list}) können müde machen. Nicht Auto fahren, wenn Sie müde sind.",
        stim: "Mehrere Stimulanzien zusammen ({list}): Herzrasen und Schlaflosigkeit.",
        vita_many: "Vitamin A aus mehreren Quellen ({list}): Überdosierungsgefahr, besonders in der Schwangerschaft.",
        dup: "Doppelte Dosis: {list} enthalten denselben Wirkstoff.",
        fiber: "{a}: mit 2 Stunden Abstand zu Medikamenten und anderen Präparaten einnehmen, weil es deren Aufnahme verringert."}
    },
    fr: {
      title: "Mes compléments", intro: "Ajoutez ce que vous prenez, y compris vos médicaments, pour savoir quand prendre chacun et s'ils vont bien ensemble. Conservé uniquement sur votre appareil.",
      addPh: "Ajouter un complément ou un médicament…", med: "Médicament", sched: "Programme de la journée", warns: "Associations",
      empty: "Rien d'ajouté pour l'instant. Tapez par ex. « D3 » ou « magnésium ».", remind: "Rappels", remindOn: "Me prévenir à chaque prise",
      remindWeb: "Les rappels et le widget fonctionnent dans l'application Android.", remindDenied: "L'autorisation des notifications n'a pas été donnée. Activez-la dans les Réglages du téléphone.",
      times: "Vos horaires", widget: "Widget : appui long sur un espace libre de l'écran d'accueil → Widgets → Boussole Vitamines.",
      disclaimer: "Conseils généraux. Suivez toujours les indications de votre médecin et de la notice.",
      add: "+ Ajouter à mes compléments", added: "✓ Dans mes compléments · retirer",
      check: "Vérifier une association", checkIntro: "Choisissez-en 2 ou plus pour voir s'ils vont bien ensemble, sans les enregistrer.",
      checkPh: "Ajouter à la vérification…", useMine: "Prendre ma liste", clear: "Effacer", remove: "Retirer",
      none: "Aucune interaction connue trouvée. Les associations les plus fréquentes sont vérifiées, pas toutes.",
      next: "Prochaine prise", wEmpty: "Ajoutez des compléments dans l'app", tomorrow: "demain", notif: "C'est l'heure de",
      slot: {wake: "Au réveil, à jeun", breakfast: "Au petit-déjeuner", lunch: "Au déjeuner", dinner: "Au dîner", bed: "Au coucher"},
      note: {empty: "à jeun, 30 minutes avant de manger", food: "pendant le repas", fat: "avec un repas contenant des graisses", water: "avec un grand verre d'eau",
        morning: "le matin, peut donner de l'énergie", bed: "30–60 minutes avant le coucher", nolate: "pas après 14 h", any: "à tout moment, régulièrement",
        levo: "à jeun, 30–60 minutes avant le repas et le café", ppi: "30 minutes avant le petit-déjeuner"},
      meds: {levo: "Lévothyroxine (T4)", anticoag: "Anticoagulant (ex. warfarine)", ssri: "Antidépresseur (ISRS/IRSN)", statin: "Statine",
        ppi: "Anti-acide (ex. oméprazole)", metformin: "Metformine", ocp: "Pilule contraceptive", diuretics: "Diurétique", steroids: "Corticoïdes (au long cours)"},
      msg: {
        space: "Espacez de {h} heures {a} et {b} : ils réduisent mutuellement leur absorption.",
        moved: "{b} : placé à « {slot} » pour rester à distance de {a}.",
        cant: "Impossible d'espacer suffisamment {a} et {b}. Modifiez vos horaires ou demandez à votre pharmacien.",
        bleed: "Risque de saignement : {b} avec {a}. Uniquement avec l'accord du médecin.",
        vitk: "La vitamine K ({b}) modifie l'effet des antivitamines K. Seulement avec le médecin, à dose stable.",
        stj_meds: "Le millepertuis modifie l'effet de nombreux médicaments, dont {a}. Seulement avec le médecin.",
        sero: "Risque de syndrome sérotoninergique : {b} avec {a}. Ne pas associer sans médecin.",
        stj_ocp: "Le millepertuis rend la pilule moins efficace.",
        ryr: "La levure de riz rouge contient une statine naturelle : avec une statine, c'est une double dose.",
        coq10_statin: "La Q10 est évoquée pour les douleurs musculaires des statines. Les données sont mitigées.",
        potassium: "Potassium et diurétique : avec certains diurétiques, le potassium peut monter dangereusement. Seulement avec le médecin.",
        b12_metformin: "Bon choix : la metformine fait baisser la B12. Faites doser la B12 une fois par an.",
        glucose: "{b} peut faire baisser la glycémie. Avec {a}, attention à l'hypoglycémie.",
        ppi_abs: "Les anti-acides réduisent l'absorption de la B12, du magnésium et du fer. Faites contrôler vos taux.",
        biotin_test: "La biotine fausse les dosages thyroïdiens : arrêtez-la 2–3 jours avant.",
        ashwa_thyroid: "L'ashwagandha peut augmenter les hormones thyroïdiennes. Contrôlez la TSH avec votre médecin.",
        iodine_thyroid: "{b} : trop d'iode peut perturber la thyroïde. Demandez à votre endocrinologue.",
        steroid_bone: "Bon choix : les corticoïdes au long cours fragilisent les os.",
        bleed_many: "Plusieurs compléments fluidifiants ensemble ({list}). Prudence avant une opération ou le dentiste.",
        sedation: "Plusieurs compléments apaisants ensemble ({list}) peuvent provoquer de la somnolence. Ne conduisez pas si vous êtes somnolent.",
        stim: "Plusieurs stimulants ensemble ({list}) : palpitations et insomnie.",
        vita_many: "Vitamine A de plusieurs sources ({list}) : risque de surdosage, surtout pendant la grossesse.",
        dup: "Double dose : {list} contiennent le même ingrédient.",
        fiber: "{a} : à prendre à 2 heures d'écart des médicaments et des autres compléments, car il réduit leur absorption."}
    }
  };

  /* ---------- state ---------- */
  const load = () => { try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch{ return {}; } };
  let S = Object.assign({items: [], times: {...DEF_TIMES}, remind: false}, load());
  S.times = Object.assign({...DEF_TIMES}, S.times || {});
  const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch{} };
  let CHECK = [];

  const start = () => {
    const V = window.VC;
    if(!V || !V.allRows().length) return setTimeout(start, 300);
    const L = TX[V.LANG] || TX.el, esc = V.esc, norm = V.norm;
    const nameOf = key => {
      if(key.startsWith("med:")) return L.meds[key.slice(4)] || key;
      const r = V.allRows().find(r => r[0] === "i" && r[1] === key);
      return r ? r[2] : key;
    };
    const short = key => nameOf(key).replace(/\s*\(.*?\)\s*/g, " ").trim();
    const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
    const min = t => { const [h, m] = (t || "0:0").split(":").map(Number); return h * 60 + m; };
    const plugin = n => { const C = window.Capacitor; if(!C) return null; try{ return C.Plugins?.[n] || C.registerPlugin?.(n); }catch{ return null; } };

    /* ---------- engine ---------- */
    const matches = (g, key) => g.startsWith("med:") ? key === g : (!key.startsWith("med:") && inG(g, key));
    function plan(keys){
      const slotOf = {}, notes = [], fixed = new Set();
      keys.forEach(k => {
        if(k.startsWith("med:")){ const m = MED_SLOT[k.slice(4)]; if(m){ slotOf[k] = m[0]; fixed.add(k); } }
        else slotOf[k] = timing(k)[0][0];
      });
      const tOf = k => min(S.times[slotOf[k]]);
      const conflicts = (k, slot) => SPACE.some(([a, b, h]) => keys.some(o => o !== k && slotOf[o] && (
        (matches(b, k) && matches(a, o)) || (matches(a, k) && matches(b, o) && !(a === "*"))) && Math.abs(min(S.times[slot]) - tOf(o)) < h * 60));
      for(let pass = 0; pass < 3; pass++){
        SPACE.forEach(([a, b, h]) => keys.forEach(x => keys.forEach(y => {
          if(x === y || !slotOf[x] || !slotOf[y] || !matches(a, x) || !matches(b, y) || (a === "*" && matches(b, x))) return;
          if(Math.abs(tOf(x) - tOf(y)) >= h * 60 || fixed.has(y)) return;
          const alt = timing(y)[0].find(s => s !== slotOf[y] && !conflicts(y, s)) || SLOTS.find(s => s !== slotOf[y] && !conflicts(y, s));
          if(alt){ slotOf[y] = alt; notes.push([2, fill(L.msg.moved, {a: short(x), b: short(y), slot: L.slot[alt]})]); }
          else { const n = notes.find(n => n[2] === y); if(!n) notes.push([2, "", y, [x]]); else if(!n[3].includes(x)) n[3].push(x); }
        })));
      }
      notes.forEach(n => { if(n[3]) n[1] = fill(L.msg.cant, {a: n[3].map(short).join(", "), b: short(n[2])}); });
      return {slotOf, notes};
    }
    function warnings(keys, slotOf){
      const apart = (x, y, h) => slotOf && slotOf[x] && slotOf[y] && Math.abs(min(S.times[slotOf[x]]) - min(S.times[slotOf[y]])) >= h * 60;
      const out = [], seen = new Set();
      const push = (lvl, txt) => { if(!seen.has(txt)){ seen.add(txt); out.push([lvl, txt]); } };
      WARN.forEach(([a, b, lvl, code]) => keys.filter(x => matches(a, x)).forEach(x => keys.filter(y => matches(b, y)).forEach(y =>
        push(lvl, fill(L.msg[code], {a: short(x), b: short(y)})))));
      SPACE.forEach(([a, b, h]) => { if(a === "*") return; keys.filter(x => matches(a, x)).forEach(x => keys.filter(y => y !== x && matches(b, y) && !apart(x, y, h)).forEach(y =>
        push(slotOf ? 2 : 1, fill(L.msg.space, {a: short(x), b: short(y), h})))); });
      const fib = keys.filter(k => inG("FIBER", k));
      if(fib.length && keys.length > fib.length && !(slotOf && fib.every(f => keys.every(k => k === f || inG("FIBER", k) || apart(f, k, 2)))))
        push(1, fill(L.msg.fiber, {a: fib.map(short).join(", ")}));
      MANY.forEach(([g, n, lvl, code]) => { const hit = keys.filter(k => !k.startsWith("med:") && inG(g, k)); if(hit.length >= n) push(lvl, fill(L.msg[code], {list: hit.map(short).join(", ")})); });
      return out.sort((p, q) => q[0] - p[0]);
    }

    /* ---------- UI ---------- */
    const css = document.createElement("style");
    css.textContent = `
.mine{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:16px;margin-top:16px}
@media (max-width:860px){.mine{grid-template-columns:1fr}}
.mine-card{background:var(--surface);border:1px solid var(--line);border-radius:22px;box-shadow:var(--shadow);padding:16px;min-width:0}
.mine-h{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.mine-h h3{margin:0;font-family:var(--display);font-size:1.05rem}
.mine-h .ico{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:var(--leaf-soft);font-size:1rem}
.mine-h .num{margin-left:auto;font-size:.78rem;color:var(--muted)}
.mine .r-n{font-size:.85rem}
.m-add{position:relative;margin:10px 0}
.m-add input{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;padding:10px 12px;font:inherit;background:var(--bg);color:var(--fg)}
.m-sug{position:absolute;left:0;right:0;top:100%;z-index:20;background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);margin-top:4px;max-height:260px;overflow:auto}
.m-sug button{display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;border:0;background:none;padding:9px 12px;font:inherit;color:var(--fg);cursor:pointer}
.m-sug button:hover,.m-sug button:focus{background:var(--leaf-soft)}
.m-sug small{color:var(--muted)}
.m-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
.m-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 6px 5px 12px;font-size:.85rem;background:var(--leaf-soft);color:var(--fg)}
.m-chip.med{background:var(--indigo-soft)}
.m-chip button{border:0;background:rgba(0,0,0,.08);border-radius:50%;width:22px;height:22px;cursor:pointer;color:inherit;line-height:1}
.m-sec{font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:14px 0 6px}
.m-slot{display:grid;grid-template-columns:62px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid var(--line)}
.m-slot:first-of-type{border-top:0}
.m-slot time{font-weight:700;font-variant-numeric:tabular-nums}
.m-slot .lbl{font-weight:600;font-size:.9rem}
.m-slot ul{margin:4px 0 0;padding:0;list-style:none}
.m-slot li{font-size:.88rem;margin:3px 0}
.m-slot li a{font-weight:600}
.m-slot li span{color:var(--muted)}
.m-warn{border-radius:12px;padding:9px 12px;margin:6px 0;font-size:.88rem;background:var(--teal-soft)}
.m-warn.l2{background:var(--sun-soft)} .m-warn.l3{background:var(--berry-soft)}
.m-warn.l3::before{content:"⚠️ "} .m-warn.l2::before{content:"• "}
.m-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
.m-times label{display:flex;flex-direction:column;font-size:.78rem;color:var(--muted);gap:3px}
.m-times input{border:1px solid var(--line);border-radius:10px;padding:6px 8px;font:inherit;background:var(--bg);color:var(--fg)}
.m-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}
.m-btn{border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:999px;padding:6px 12px;font:inherit;font-size:.85rem;cursor:pointer}
.m-addbtn{margin-top:10px;border:0;border-radius:999px;padding:8px 14px;font:inherit;font-weight:600;cursor:pointer;background:var(--leaf);color:#fff}
.m-addbtn.on{background:var(--leaf-soft);color:var(--leaf)}
.m-disc{font-size:.75rem;color:var(--muted);margin-top:12px}`;
    document.head.appendChild(css);

    const sec = document.createElement("section");
    sec.className = "mine";
    sec.setAttribute("aria-label", L.title);
    document.getElementById("result").after(sec);

    const candidates = q => {
      const n = norm(q); if(n.length < 2) return [];
      const meds = MEDS.map(m => ["med:" + m, L.meds[m]]).filter(([, nm]) => norm(nm).includes(n));
      const sup = V.allRows().filter(r => r[0] === "i" && (norm(r[2]).includes(n) || (r[4] || "").includes(n)))
        .sort((a, b) => (norm(a[2]).startsWith(n) ? 0 : 1) - (norm(b[2]).startsWith(n) ? 0 : 1)).slice(0, 8).map(r => [r[1], r[2]]);
      return [...sup, ...meds].slice(0, 10);
    };
    const picker = (ph, onPick) => {
      const wrap = document.createElement("div"); wrap.className = "m-add";
      wrap.innerHTML = `<input type="text" autocomplete="off" placeholder="${esc(ph)}" aria-label="${esc(ph)}"><div class="m-sug" hidden role="listbox"></div>`;
      const inp = wrap.querySelector("input"), box = wrap.querySelector(".m-sug");
      inp.addEventListener("input", () => {
        const c = candidates(inp.value);
        box.innerHTML = c.map(([k, nm]) => `<button type="button" data-k="${esc(k)}"><span>${esc(nm)}</span>${k.startsWith("med:") ? `<small>${esc(L.med)}</small>` : ""}</button>`).join("");
        box.hidden = !c.length;
      });
      box.addEventListener("pointerdown", e => e.preventDefault());
      box.addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; onPick(b.dataset.k); inp.value = ""; box.hidden = true; inp.focus(); });
      inp.addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); const b = box.querySelector("button"); if(b && !box.hidden) b.click(); } if(e.key === "Escape") box.hidden = true; });
      inp.addEventListener("blur", () => setTimeout(() => box.hidden = true, 150));
      return wrap;
    };
    const chips = (keys, onRemove) => {
      const d = document.createElement("div"); d.className = "m-chips";
      d.innerHTML = keys.map(k => `<span class="m-chip ${k.startsWith("med:") ? "med" : ""}">${esc(nameOf(k))}<button type="button" data-k="${esc(k)}" aria-label="${esc(L.remove)}">×</button></span>`).join("");
      d.addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if(b) onRemove(b.dataset.k); });
      return d;
    };
    const warnHTML = list => list.map(([l, t]) => `<div class="m-warn l${l}">${esc(t)}</div>`).join("");

    function render(){
      const keys = S.items, p = plan(keys), w = [...warnings(keys, p.slotOf), ...p.notes.filter(n => !n[3]).map(n => [1, n[1]]), ...p.notes.filter(n => n[3]).map(n => [2, n[1]])];
      sec.innerHTML = `<div class="mine-card" id="mineCard"><div class="mine-h"><span class="ico">💊</span><h3>${esc(L.title)}</h3><span class="num">${keys.length || ""}</span></div><p class="r-n">${esc(L.intro)}</p></div>
        <div class="mine-card" id="checkCard"><div class="mine-h"><span class="ico">🔎</span><h3>${esc(L.check)}</h3></div><p class="r-n">${esc(L.checkIntro)}</p></div>`;
      const card = sec.querySelector("#mineCard");
      card.append(picker(L.addPh, k => { if(!S.items.includes(k)){ S.items.push(k); changed(); } }));
      if(!keys.length) card.insertAdjacentHTML("beforeend", `<p class="r-n">${esc(L.empty)}</p>`);
      else {
        card.append(chips(keys, k => { S.items = S.items.filter(x => x !== k); changed(); }));
        const bySlot = SLOTS.map(s => [s, keys.filter(k => p.slotOf[k] === s)]).filter(([, ks]) => ks.length);
        card.insertAdjacentHTML("beforeend", `<div class="m-sec">${esc(L.sched)}</div>` + bySlot.map(([s, ks]) => `<div class="m-slot"><time>${esc(S.times[s])}</time><div><div class="lbl">${esc(L.slot[s])}</div><ul>${
          ks.map(k => { const note = k.startsWith("med:") ? L.note[MED_SLOT[k.slice(4)][1]] : L.note[timing(k)[1]];
            return `<li>${k.startsWith("med:") ? `<b>${esc(nameOf(k))}</b>` : `<a href="#i-${esc(k)}">${esc(nameOf(k))}</a>`} <span>· ${esc(note)}</span></li>`; }).join("")}</ul></div></div>`).join(""));
        if(w.length) card.insertAdjacentHTML("beforeend", `<div class="m-sec">${esc(L.warns)}</div>` + warnHTML(w));
        card.insertAdjacentHTML("beforeend", `<div class="m-sec">${esc(L.times)}</div><div class="m-times">${SLOTS.map(s => `<label>${esc(L.slot[s])}<input type="time" data-slot="${s}" value="${esc(S.times[s])}"></label>`).join("")}</div>
          <div class="m-sec">${esc(L.remind)}</div>${V.NATIVE ? `<div class="m-row"><label><input type="checkbox" id="mRemind" ${S.remind ? "checked" : ""}> ${esc(L.remindOn)}</label></div><p class="r-n" id="mRemindMsg"></p><p class="r-n">${esc(L.widget)}</p>` : `<p class="r-n">${esc(L.remindWeb)}</p>`}
          <p class="m-disc">${esc(L.disclaimer)}</p>`);
        card.querySelectorAll(".m-times input").forEach(i => i.addEventListener("change", () => { if(i.value){ S.times[i.dataset.slot] = i.value; changed(); } }));
        const r = card.querySelector("#mRemind");
        if(r) r.addEventListener("change", () => { S.remind = r.checked; changed(true); });
      }
      const cc = sec.querySelector("#checkCard");
      cc.append(picker(L.checkPh, k => { if(!CHECK.includes(k)){ CHECK.push(k); render(); } }));
      cc.insertAdjacentHTML("beforeend", `<div class="m-row">${S.items.length ? `<button type="button" class="m-btn" id="mUse">${esc(L.useMine)}</button>` : ""}${CHECK.length ? `<button type="button" class="m-btn" id="mClr">${esc(L.clear)}</button>` : ""}</div>`);
      if(CHECK.length){
        cc.append(chips(CHECK, k => { CHECK = CHECK.filter(x => x !== k); render(); }));
        if(CHECK.length > 1){ const cw = warnings(CHECK); cc.insertAdjacentHTML("beforeend", cw.length ? warnHTML(cw) : `<div class="m-warn">${esc(L.none)}</div>`); }
      }
      cc.querySelector("#mUse")?.addEventListener("click", () => { CHECK = [...new Set([...CHECK, ...S.items])]; render(); });
      cc.querySelector("#mClr")?.addEventListener("click", () => { CHECK = []; render(); });
      sec.querySelectorAll('a[href^="#i-"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); V.go("i", a.getAttribute("href").slice(3)); }));
      addButton();
    }

    /* ---------- reminders and widget (Android app only) ---------- */
    async function syncNative(askPermission){
      if(!V.NATIVE) return;
      const p = plan(S.items);
      const slots = SLOTS.map(s => ({s, keys: S.items.filter(k => p.slotOf[k] === s)})).filter(x => x.keys.length);
      const W = plugin("VcWidget");
      try{ await W?.set({data: JSON.stringify({title: L.next, empty: L.wEmpty, tomorrow: L.tomorrow,
        slots: slots.map(x => ({t: S.times[x.s], label: L.slot[x.s], items: x.keys.map(short).join(", ")}))})}); }catch{}
      const N = plugin("LocalNotifications"); if(!N) return;
      try{
        await N.cancel({notifications: SLOTS.map((_, i) => ({id: 9100 + i}))});
        if(!S.remind || !slots.length) return;
        let perm = await N.checkPermissions();
        if(perm.display !== "granted" && askPermission) perm = await N.requestPermissions();
        const msg = document.getElementById("mRemindMsg");
        if(perm.display !== "granted"){ if(msg) msg.textContent = L.remindDenied; return; }
        if(msg) msg.textContent = "";
        await N.schedule({notifications: slots.map(x => { const [h, m] = S.times[x.s].split(":").map(Number);
          return {id: 9100 + SLOTS.indexOf(x.s), title: `💊 ${L.notif}: ${x.keys.map(short).join(", ")}`, body: `${S.times[x.s]} · ${L.slot[x.s]}`,
            schedule: {on: {hour: h, minute: m}, allowWhileIdle: true}, isExactNotification: false}; })});
      }catch(e){ console.warn("reminders", e); }
    }
    function changed(askPermission){ save(); render(); syncNative(askPermission); }

    /* ---------- "add to my supplements" button on a supplement page ---------- */
    function addButton(){
      const m = /^#i-(.+)$/.exec(location.hash), head = document.querySelector("#result .result-head > div");
      if(!m || !head) return;
      const id = decodeURIComponent(m[1]);
      let b = head.querySelector(".m-addbtn");
      if(!b){ b = document.createElement("button"); b.type = "button"; b.className = "m-addbtn"; head.append(b);
        b.addEventListener("click", () => { S.items = S.items.includes(id) ? S.items.filter(x => x !== id) : [...S.items, id]; changed(); }); }
      const on = S.items.includes(id);
      b.textContent = on ? L.added : L.add; b.classList.toggle("on", on);
    }
    new MutationObserver(() => addButton()).observe(document.getElementById("result"), {childList: true});

    render();
    syncNative(false);
  };
  start();
})();
