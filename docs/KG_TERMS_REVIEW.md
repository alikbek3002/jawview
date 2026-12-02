# Kyrgyz terminology — review needed

The Kyrgyz (KG) interface was written by the team without a professional medical translator.
Terms below need review by a **native speaker with dental / medical background** before any
use with real users. Each feature team adds rows when it adds KG strings that contain medical,
anatomical or technical terms.

Status values: `to review` · `approved` · `changed` (put the approved wording in "Reviewed KG").

Prefilled on 2026-11-27 from `src/i18n/locales/kg/anatomy.json`, `common.json`, `import.json`,
`workspace.json`. UI words that are not domain terms (Back, Open, Close…) are omitted.

## Anatomy (highest priority)

| Key | EN | RU | KG (current) | Reviewer question | Reviewed KG | Status |
|---|---|---|---|---|---|---|
| anatomy.upperJaw | Upper Jaw | Верхняя челюсть | Үстүнкү жаак | Is "жаак" the accepted clinical term for maxilla, or is a Latin/Russian borrowing used in dentistry? | | to review |
| anatomy.lowerJaw | Lower Jaw | Нижняя челюсть | Астынкы жаак | Same for mandible | | to review |
| anatomy.upperTeeth | Upper Teeth | Верхние зубы | Үстүнкү тиштер | | | to review |
| anatomy.lowerTeeth | Lower Teeth | Нижние зубы | Астынкы тиштер | | | to review |
| anatomy.tooth.incisor-central | Central incisor | Центральный резец | Борбордук кесүүчү тиш | Is "кесүүчү тиш" standard for incisor? | | to review |
| anatomy.tooth.incisor-lateral | Lateral incisor | Боковой резец | Каптал кесүүчү тиш | | | to review |
| anatomy.tooth.canine | Canine | Клык | Азуу тиш | **Possible error:** "азуу" is also used for molars; is "ит азуу" or "казык тиш" correct for canine? | | to review |
| anatomy.tooth.premolar | Premolar | Премоляр | Кичи азуу (премоляр) | Accepted term? Keep Latin in brackets? | | to review |
| anatomy.tooth.molar | Molar | Моляр | Чоң азуу (моляр) | Accepted term? Conflicts with canine above | | to review |
| workspace.chart.title | Dental chart (FDI) | Зубная формула (FDI) | Тиш формуласы (FDI) | Clinical term for dental chart / formula | | to review |
| workspace.chart.note | Absent or unmapped teeth are not a diagnosis. | Отсутствующие или несопоставленные зубы — не диагноз. | Жок же дал келтирилбеген тиштер — диагноз эмес. | Is "дал келтирилбеген" clear for "unmapped"? | | to review |
| workspace.props.types.jaw | Jaw | Челюсть | Жаак | | | to review |

## Imaging terms

| Key | EN | RU | KG (current) | Reviewer question | Reviewed KG | Status |
|---|---|---|---|---|---|---|
| workspace.slices.axial | Axial | Аксиальная | Аксиалдык | Standard radiology term in KG? | | to review |
| workspace.slices.coronal | Coronal | Корональная | Корондук | "Корондук" vs "корональдык" vs "фронталдык" | | to review |
| workspace.slices.sagittal | Sagittal | Сагиттальная | Сагитталдык | | | to review |
| workspace.slices.emptyTitle | No volumetric data | Нет объёмных данных | Көлөмдүк маалымат жок | | | to review |
| workspace.slices.emptyBody | 3D surface models do not contain slice images. | … | Беттик 3D моделдерде кесинди сүрөттөр жок. | "Кесинди" for slice — accepted? | | to review |
| workspace.slices.future | DICOM viewer & MPR — v0.3 | … | DICOM көрүүчү жана MPR — v0.3 | | | to review |
| import.errors.dicom-not-yet | DICOM processing — coming in the next research build. | … | DICOM иштетүү кийинки изилдөө версиясында болот. | | | to review |
| import.errors.image-not-3d | Images … cannot be turned into 3D anatomy. | … | Сүрөттөр (JPG, PNG…) 3D модель эмес жана 3D анатомияга айланбайт. | | | to review |

## Safety and legal wording

| Key | EN | KG (current) | Reviewer question | Reviewed KG | Status |
|---|---|---|---|---|---|
| common.disclaimer | Research prototype. Not intended for diagnosis or clinical decision-making. | Изилдөө прототиби. Диагноз коюуга жана клиникалык чечим кабыл алууга арналган эмес. | Must be legally unambiguous | | to review |
| common.syntheticLabel | Synthetic demonstration anatomy — not patient data. | Синтетикалык демонстрациялык анатомия — бейтаптын маалыматы эмес. | | | to review |
| workspace.info.syntheticNotice | … No real patient information is used. | … Чыныгы бейтаптардын маалыматы колдонулбайт. | | | to review |
| workspace.overlay.local | Local file — not validated for clinical use | Жергиликтүү файл — клиникалык колдонуу үчүн текшерилген эмес | | | to review |
| workspace.export.note | Exports are not surgically accurate. | Экспорт хирургиялык тактыкка ээ эмес. | | | to review |
| workspace.tools.measure | Measurements — disabled: requires verified geometric scale | Өлчөөлөр жеткиликсиз: текшерилген геометриялык масштаб керек | | | to review |
| common.nav.patient | Patient Mode | Бейтап режими | "Бейтап" vs "пациент" — which do patients expect? | | to review |

## Technical / UI terms with possible ambiguity

| Key | EN | KG (current) | Issue | Reviewed KG | Status |
|---|---|---|---|---|---|
| workspace.props.types.mesh / workspace.tree.meshes | Mesh / Meshes | Тор / Торлор | **Same word as "grid"** (`workspace.tools.grid` = "Тор") — needs disambiguation | | to review |
| workspace.tools.grid | Toggle grid | Тор (G) | see above | | to review |
| workspace.props.opacity | Opacity | Тунук эместик | Natural wording? | | to review |
| workspace.tree.isolate / props.isolate | Isolate | Обочолоо | Understandable to clinicians? | | to review |
| workspace.noCase, workspace.info.* "case" | Case | Учур | "Учур" usually means "moment/instance"; for a clinical case "окуя", "иш" or "кейс"? | | to review |
| common.nav.cases | Cases | Изилдөөлөр | Inconsistent with "Учур" used elsewhere for case | | to review |
| workspace.title / common.nav.workspace | Workspace | Иш аймагы / Иш чөйрөсү | Two different translations for one concept | | to review |
| workspace.info.teeth | Mapped teeth | Дал келтирилген тиштер | | | to review |
| common.localOnly | Local processing | Жергиликтүү иштетүү | | | to review |

## X-ray → 3D terms (`xray`, `neural`, `viewer`, `landing.xray`, `pages.dashboard`) — added v0.2

Highest priority after the safety wording: doctors use these while annotating, and the
estimate label is the main honesty guarantee.

| Key | EN | RU | KG (current) | Reviewer question | Reviewed KG | Status |
|---|---|---|---|---|---|---|
| viewer.estimatedLabel / xray.result.label | Estimated from a 2D X-ray — not a measured reconstruction | Оценка по 2D-снимку — не измеренная реконструкция | 2D-сүрөт боюнча баалоо — өлчөнгөн реконструкция эмес / Рентгенден болжолдонгон — өлчөнгөн эмес | **Safety wording.** "Болжолдуу" (approximate) vs "баалоо" (assessment) — which reads as "estimate, not measurement"? Should be one wording everywhere | | to review |
| xray.disclaimer, landing.xray.limit | … not a measured reconstruction … CBCT remains necessary | … по-прежнему нужна КЛКТ | … КНКТ мурдагыдай эле керек | **Is "КНКТ" (конустук нурлуу КТ) used in Kyrgyz clinics, or do doctors say "КЛКТ" / "CBCT"?** | | to review |
| xray.image.alt, landing.xray.diagram.pano | Panoramic X-ray / 2D panoramic | Панорамный снимок / ОПТГ | Панорамалык рентген сүрөт / 2D панорама | "ОПТГ" kept from Russian in `xray.load.lead` — acceptable? | | to review |
| xray.params.title, archWidth, archDepth | Arch shape / width / depth | Форма / ширина / глубина дуги | Доганын формасы / туурасы / тереңдиги | **Inconsistent:** `landing.xray` uses "тиш катары" for dental arch, `xray` uses "дога". Pick one clinical term | | to review |
| xray.calibrate.guides.occlusalY | Occlusal plane | Окклюзионная плоскость | Окклюзиялык тегиздик | Accepted term? | | to review |
| xray.calibrate.guides.upperApexY / lowerApexY | Upper / lower apices | Верхушки корней | Үстүнкү / астынкы тамыр учтары | "Тамыр учу" for root apex — accepted? | | to review |
| xray.calibrate.hints.left | distal surface | дистальная поверхность | дисталдык бет | | | to review |
| xray.params.rootScale | Root length | Длина корня | Тамырдын узундугу | | | to review |
| xray.params.tilt, landing.xray.steps.annotate | Tilt (crown to distal) | Наклон | Жантаюу | "Жантаюу" vs "кыйшаюу" for tooth inclination | | to review |
| xray.params.boneHeight | Bone height | Высота кости | Сөөктүн бийиктиги | "Альвеолярдык сөөк" needed? | | to review |
| xray.status.present / missing / implant / crown | Present / Missing / Implant / Crown | Есть / Отсутствует / Имплант / Коронка | Бар / Жок / Имплант / Коронка | "Жок" must not read as a diagnosis ("tooth absent" ≠ "extraction indicated") | | to review |
| xray.origin.model, neural.title | neural model / Neural estimate | нейросетевая модель | нейрон тармак / нейрондук баалоо / нейрондук модель (pages) | **Three variants** for "neural model" across files — unify | | to review |
| neural.unavailable.noModel, pages.dashboard.status.notInstalled | No trained model is installed / Not installed | Не установлена | Үйрөтүлгөн модель орнотулган эмес / Орнотулган эмес | "Үйрөтүлгөн" (trained) — natural for ML context? | | to review |
| xray.neural.note | A model suggestion is … not a finding | … не заключение | … корутунду эмес | "Корутунду" for clinical finding/conclusion — accepted? | | to review |
| landing.xray.cannot.b | Position of the nerve canal | Положение нервного канала | Нерв каналынын жайгашуусу | Clinical term for mandibular canal in KG | | to review |
| landing.xray.lead | estimated, personalised 3D jaw | оценочная персональная 3D-модель | болжолдуу жеке 3D жаак модели | "Жеке" for personalised — natural? | | to review |
| landing.xray.title | From an ordinary X-ray to 3D | Из обычного рентгена — в 3D | Кадимки рентген сүрөттөн — 3D моделге | Headline wording; native-speaker check | | to review |
| landing.tech.roadmap.v04 | Training pairs synthesised from CBCT | Пары синтезируются из КЛКТ | Окутуучу жуптар КНКТдан синтезделет | Research term; low priority | | to review |

## Other namespaces (`ai`, `patient`, `cases`, `pages`) — patient-facing first

| Key | EN | KG (current) | Reviewer question | Reviewed KG | Status |
|---|---|---|---|---|---|
| ai.demoLabel | AI demonstration — … No neural network inference is performed | ИИ демонстрациясы — … Нейрон тармагы иштетилген жок | **Safety wording**; "ИИ" vs "ЖИ" (жасалма интеллект) — which is standard in KG? | | to review |
| ai.sections.segmentation.title | Automatic Segmentation | Автоматтык сегментация | Loanword acceptable? | | to review |
| ai.sections.bone.title | Bone Separation | Сөөктү бөлүү | | | to review |
| patient.educational | Not a diagnosis or treatment advice | Бул диагноз же дарылоо боюнча кеңеш эмес | **Safety wording** read by patients | | to review |
| patient.explain.upperJaw / lowerJaw | maxilla / mandible | Үстүнкү жаак / Астынкы жаак … баш сөөк | Latin terms omitted in KG — add in brackets? | | to review |
| patient.explain.canine | Canines | Азуу тиштер | **Conflicts** with "азуу" for molars (see Dental terms above) | | to review |
| patient.explain.molar | Molars | Чоң азуулар | see above | | to review |
| patient.notes.title | Doctor's notes (demo) | Дарыгердин эскертмелери (демо) | | | to review |
| cases.teeth.title | Individual Teeth Exploration | Тиштерди өзүнчө изилдөө | | | to review |
| pages.dashboard.status.xrayLabel | X-ray → 3D | Рентген → 3D | (was "Рентген боюнча баалоо"; unified with the module name) | | to review |

## Redesign, week 1 (December 2026) — new patient-facing and doctor wording

One term for the estimate everywhere: EN "Estimated 3D", RU «Примерная 3D», KG «Болжолдуу 3D»
(replaces «баалоо» / «болжолдонгон» on labels).

| Key | EN | KG (current) | Reviewer question | Reviewed KG | Status |
|---|---|---|---|---|---|
| viewer.estimatedLabel | Estimated 3D from a 2D X-ray — not a measured reconstruction | 2D рентгенден болжолдуу 3D — өлчөнгөн реконструкция эмес | **Safety wording**, shown on every estimate view incl. Patient Mode | | to review |
| patient.story.implant.body | an artificial root that holds a crown | коронканы кармаган жасалма тамыр | plain language for patients — natural? | | to review |
| patient.story.crown.body | a strong cap that protects the tooth | тишти коргогон бекем калпак | "калпак" for crown cap — understandable? | | to review |
| patient.story.missing.body | there is no tooth here | бул жерде тиш жок | | | to review |
| patient.story.snapshot.body | as if the arch were unrolled into a strip | дога тилкеге жайылгандай | explains a panoramic X-ray to a patient | | to review |
| xray.words.tilt.* | crown to the midline / upright / crown to the back | коронкасы ортого / түз / коронкасы артка | mesial/distal in plain words | | to review |
| xray.words.depth.less | flatter (arch) | тайыз | "тайыз" = shallow; better word for a flatter arch? | | to review |
| xray.annotate.brushLabel | Mark as: | Белгилөө: | redesign week 2: "brush" dropped in all languages | | to review |
| xray.status.missing | Missing | Тиш жок | was "Жок"; now the same words as the sidebar group | | to review |
| workspace.view.roots | Roots (see-through bone) | Тамырлар | | | to review |
| workspace.changes.title | Changes from the X-ray | Сүрөт боюнча өзгөрүүлөр | | | to review |
| workspace.marked.title | Marked on the X-ray | Сүрөттө белгиленген | | | to review |
| workspace.present.button | Present (presentation mode) | Көрсөтүү | could be confused with "show"; alternative "Презентация"? | | to review |
| pages.settings.langSystem | System ({{name}}) | Системадагыдай ({{name}}) | | | to review |
| xray.neural.chip | Auto-annotation — in research | Авто-белгилөө — изилдөөдө | | | to review |
| xray.fold.how | A panoramic is the dental arch unrolled into a strip… | Панорама — тилкеге жайылган тиш догасы… | method explanation for the jury | | to review |

## Still to add

`landing.json` (non-X-ray sections), `pages.json` (settings), `import.json` — mostly UI wording, lower priority. Feature owners add new medical terms here when they add keys.
