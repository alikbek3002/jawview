# Kyrgyz terminology review

The Kyrgyz (KG) interface was written by the team without a professional medical translator.
Reviewed on 2026-12-03 against established Kyrgyz medical usage (dictionaries / Kyrgyz medical
literature); a native dental specialist may still refine wording. Each feature team adds rows
when it adds KG strings that contain medical, anatomical or technical terms.

Status values: `to review` · `approved` (current wording kept) · `changed` (the "Reviewed KG"
column holds the new wording that is now in `src/i18n/locales/kg/`).

Prefilled on 2026-11-27, reviewed on 2026-12-03. UI words that are not domain terms (Back,
Open, Close…) are omitted.

## Conventions adopted in the review (apply to all new KG strings)

| Concept | KG term used everywhere | Notes |
|---|---|---|
| upper / lower (jaw, teeth, arch) | **үстүңкү / астыңкы** | Literary spelling with ң (like алдыңкы, артыңкы). «үстүнкү / астынкы» was colloquial spelling; replaced in all files. |
| jaw / maxilla / mandible | жаак · үстүңкү жаак · астыңкы жаак | Standard anatomical term; Latin not added on patient-facing screens. |
| incisor | кесүүчү тиш | School-anatomy and medical usage. |
| canine | **ит азуу тиш** | «азуу» alone means a back (molar) tooth; «ит азуу» is the established word for the canine. |
| premolar / molar | **кичи азуу тиш (премоляр) / чоң азуу тиш (моляр)** | Latin-derived term in brackets where space allows; no clash with canine any more. |
| crown (restoration) | **таажы** (patient story title: «Таажы (коронка)») | «тиш таажысы»; the colloquial loan «коронка» is shown once in brackets for patients. |
| implant | имплант | Common clinical loan; kept. |
| root / root apex | тамыр / тамыр учу | |
| bone / alveolar bone height | сөөк / сөөктүн бийиктиги | |
| dental arch | **тиш догасы** (short: дога) | Replaces mixed «тиш катары» (= tooth row) / «дога». |
| X-ray image / panoramic | рентген сүрөтү / панорамалык сүрөт (ОПТГ) | Izafet form «рентген сүрөтү», not «рентген сүрөт». |
| CBCT | **КЛКТ** | Same abbreviation as in Russian, as Kyrgyz clinics use it; «КНКТ» removed. |
| Estimated 3D / estimate | **болжолдуу 3D · болжолдоо** | «баалоо» (assessment) removed from estimate labels: it can read as a clinical evaluation. «Сапатты баалоо» (quality assessment) keeps «баалоо». |
| Neural network / model | **нейрон тармагы** | One form; replaces «нейрон тармак», «нейрондук …», «нейротармак». |
| AI | **ЖИ** (жасалма интеллект) | Kyrgyz abbreviation; replaces Russian «ИИ». |
| Mesh (3D) | **полигондук тор** | Disambiguated from the floor grid «тор». |
| Slice | кесик (томографиялык кесик) | «кесинди» means a line segment in Kyrgyz geometry. |
| Note (user note) | эскертме | «эскертүү» (= warning) removed for notes. |
| App | колдонмо | One word; «тиркеме» removed. |
| Case | учур | Kept: «учур» = «случай» (Юдахин), used consistently. |
| Patient | бейтап | Standard Kyrgyz medical term. |

## Anatomy (highest priority)

| Key | EN | RU | KG (before review) | Reviewer question / decision | Reviewed KG | Status |
|---|---|---|---|---|---|---|
| anatomy.upperJaw | Upper Jaw | Верхняя челюсть | Үстүнкү жаак | «жаак» is the accepted term; spelling fixed to literary ң | Үстүңкү жаак | changed |
| anatomy.lowerJaw | Lower Jaw | Нижняя челюсть | Астынкы жаак | Same | Астыңкы жаак | changed |
| anatomy.upperTeeth | Upper Teeth | Верхние зубы | Үстүнкү тиштер | Spelling | Үстүңкү тиштер | changed |
| anatomy.lowerTeeth | Lower Teeth | Нижние зубы | Астынкы тиштер | Spelling | Астыңкы тиштер | changed |
| anatomy.tooth.incisor-central | Central incisor | Центральный резец | Борбордук кесүүчү тиш | «кесүүчү тиш» is standard | Борбордук кесүүчү тиш | approved |
| anatomy.tooth.incisor-lateral | Lateral incisor | Боковой резец | Каптал кесүүчү тиш | | Каптал кесүүчү тиш | approved |
| anatomy.tooth.canine | Canine | Клык | Азуу тиш | Was an error: «азуу» = molar. «Ит азуу» is the established word for canine | Ит азуу тиш | changed |
| anatomy.tooth.premolar | Premolar | Премоляр | Кичи азуу (премоляр) | Accepted; «тиш» added for a full term, Latin kept in brackets | Кичи азуу тиш (премоляр) | changed |
| anatomy.tooth.molar | Molar | Моляр | Чоң азуу (моляр) | Accepted; conflict with canine removed | Чоң азуу тиш (моляр) | changed |
| ai.groups.canine / premolar / molar | Canines / Premolars / Molars | Клыки / Премоляры / Моляры | Азуу тиштер / Кичи азуулар / Чоң азуулар | Same conflict | Ит азуу тиштер / Кичи азуу тиштер / Чоң азуу тиштер | changed |
| workspace.chart.title | Dental chart (FDI) | Зубная формула (FDI) | Тиш формуласы | Clinical calque of «зубная формула», in use | Тиш формуласы | approved |
| workspace.chart.note | Absent or unmapped teeth are not a diagnosis. | … | Жок же дал келтирилбеген тиштер — диагноз эмес. | «дал келтирилбеген» is clear for "unmapped" | (unchanged) | approved |
| workspace.chart.noteXray | Absence is from the X-ray annotation, not a diagnosis | … | Тиштин жоктугу — сүрөттү белгилөө боюнча, диагноз эмес. | Clumsy case use | Тиштин жоктугу сүрөттөгү белгилөө боюнча гана көрсөтүлөт, бул диагноз эмес. | changed |
| workspace.props.types.jaw | Jaw | Челюсть | Жаак | | Жаак | approved |
| patient.explain.upperJaw / lowerJaw | maxilla / mandible | … | Үстүнкү жаак … бекиген / Астынкы жаак … | Spelling; «бекиген» → «бириккен» (fused); Latin not needed for patients | Үстүңкү жаак баш сөөккө кыймылсыз бириккен… / Астыңкы жаак — баш сөөктүн жалгыз кыймылдуу сөөгү… | changed |
| patient.explain.canine | Canines | Клыки | Азуу тиштер — … | Conflict with molars | Ит азуу тиштер — … | changed |
| patient.explain.premolar / molar | Premolars / Molars | … | Кичи азуулар … / Чоң азуулар … | Full terms + Latin in brackets once | Кичи азуу тиштер (премолярлар) … / Чоң азуу тиштер (молярлар) … | changed |

## Imaging terms

| Key | EN | RU | KG (before review) | Reviewer question / decision | Reviewed KG | Status |
|---|---|---|---|---|---|---|
| workspace.slices.axial | Axial | Аксиальная | Аксиалдык | Standard adaptation (-альный → -алдык) | Аксиалдык | approved |
| workspace.slices.coronal | Coronal | Корональная | Корондук | «Корондук» is not a word; same pattern as аксиалдык | Короналдык | changed |
| workspace.slices.sagittal | Sagittal | Сагиттальная | Сагитталдык | | Сагитталдык | approved |
| workspace.slices.emptyTitle | No volumetric data | Нет объёмных данных | Көлөмдүк маалымат жок | | Көлөмдүк маалымат жок | approved |
| workspace.slices.emptyBody | 3D surface models do not contain slice images. | … | Беттик 3D моделдерде кесинди сүрөттөр жок. | «кесинди» = line segment; slice = «кесик» | Беттик 3D моделдерде кесиктер жок. | changed |
| workspace.slices.future | DICOM viewer & MPR | … | DICOM көрүүчү жана MPR | «көрүүчү» = a person who watches | DICOM көрүү жана MPR — v0.5 | changed |
| landing.tech.roadmap.v05 | DICOM / CBCT viewer; series, slices, MPR | … | DICOM / КНКТ көрүүчү; … кесиндилер … | Same two issues + CBCT abbreviation | DICOM / КЛКТ көрүү; … кесиктер … | changed |
| import.errors.dicom-not-yet | DICOM processing — coming in the next research build. | … | DICOM иштетүү кийинки изилдөө версиясында болот. | | (unchanged) | approved |
| import.errors.image-not-3d | Images … cannot be turned into 3D anatomy. | … | Сүрөттөр (JPG, PNG…) 3D модель эмес жана 3D анатомияга айланбайт. | | (unchanged) | approved |

## Safety and legal wording

| Key | EN | KG (before review) | Reviewer question / decision | Reviewed KG | Status |
|---|---|---|---|---|---|
| common.disclaimer | Research prototype. Not intended for diagnosis or clinical decision-making. | Изилдөө прототиби. Диагноз коюуга жана клиникалык чечим кабыл алууга арналган эмес. | Unambiguous and grammatical | (unchanged) | approved |
| common.syntheticLabel | Synthetic demonstration anatomy — not patient data. | Синтетикалык демонстрациялык анатомия — бейтаптын маалыматы эмес. | | (unchanged) | approved |
| workspace.info.syntheticNotice | … No real patient information is used. | … Чыныгы бейтаптардын маалыматы колдонулбайт. | | (unchanged) | approved |
| workspace.overlay.local | Local file — not validated for clinical use | Жергиликтүү файл — клиникалык колдонуу үчүн текшерилген эмес | | (unchanged) | approved |
| workspace.export.note | Exports are not surgically accurate. | Экспорт хирургиялык тактыкка ээ эмес. | | (unchanged) | approved |
| workspace.tools.measure | Measurements — disabled: requires verified geometric scale | Өлчөөлөр жеткиликсиз: текшерилген геометриялык масштаб керек | (key no longer present in KG files) | — | approved |
| neural.disclaimer | … This is an approximation, not a diagnosis or a measurement … | Бул болжолдуу баа, диагноз же өлчөө эмес … | **Was ambiguous**: could read "not an estimate, diagnosis or measurement" | Бул болжолдуу баа гана — диагноз да, өлчөө да эмес; аны стоматолог текшериши керек. Бир 2D сүрөт боюнча жеке 3D анатомияны калыбына келтирүү мүмкүн эмес. | changed |
| ai.legend, ai.steps.revealing | Predefined layers | Аныкталган катмарлар / Алдын ала аныкталган … | «аныкталган» can read as "detected" — suggests real inference | Алдын ала берилген катмарлар / Алдын ала берилген анатомиялык катмарлар көрсөтүлүүдө | changed |
| common.nav.patient | Patient Mode | Бейтап режими | «бейтап» is the standard Kyrgyz medical word; patients understand it | Бейтап режими | approved |

## Technical / UI terms with possible ambiguity

| Key | EN | KG (before review) | Issue / decision | Reviewed KG | Status |
|---|---|---|---|---|---|
| workspace.props.types.mesh, import.errors.empty-model, workspace.info.importedNotice | Mesh / Meshes | Тор / Торлор | Same word as the floor grid | Полигондук тор / полигондук торлор | changed |
| workspace.topbar.hideGrid / showGrid, pages.settings.grid | Grid | Тор | Grid keeps «тор» now that mesh is disambiguated | Торду жашыруу / Торду көрсөтүү / Модель астындагы тор | approved |
| workspace.props.opacity | Opacity | Тунук эместик | Grammatical (тунук эмес + -тик), understood | Тунук эместик | approved |
| workspace.props.visible | Visibility | Көрүнүү | Verbal noun; noun of state is clearer | Көрүнүмдүүлүк | changed |
| workspace.tree.isolate / props.isolate | Isolate | Тандалганы гана / Ушул объект гана | Already plain words (earlier «Обочолоо» is gone) | (unchanged) | approved |
| workspace.noCase, workspace.info.*, common.nav.cases | Case / Cases | Учур / Учурлар | «учур» also means «случай»; used consistently in all files | Учур / Учурлар | approved |
| workspace.title / common.nav.workspace | Workspace | Иш аймагы | Already unified | Иш аймагы | approved |
| workspace.info.teeth | Mapped teeth | Дал келтирилген тиштер | | (unchanged) | approved |
| common.localOnly | Local processing | Жергиликтүү иштетүү | | (unchanged) | approved |
| workspace.tabs.notes, workspace.notes.* , pages.dashboard.actions.openWorkspace.desc | Notes | Эскертүүлөр / эскертүү / эскертмелер | «эскертүү» = warning; mixed forms | Эскертмелер / эскертме | changed |
| common.launchApp, pages.nav.label, pages.*.note/where | App | Тиркеме / Колдонмо | Two words for one concept | Колдонмо | changed |
| workspace.present.button / exit | Present (presentation mode) | Көрсөтүү | Same word as "Show" in the tree | Презентация / Презентациядан чыгуу | changed |
| landing.tech.offline | works without a network | тармаксыз | «тармак» also = neural network here | интернетсиз | changed |
| viewer.webgl / error / loading | 3D view | 3D-көрүү | Hyphenated calque; «көрүнүш» used elsewhere | 3D көрүнүш … | changed |

## X-ray → 3D terms (`xray`, `neural`, `viewer`, `landing.xray`, `pages.dashboard`)

| Key | EN | RU | KG (before review) | Reviewer question / decision | Reviewed KG | Status |
|---|---|---|---|---|---|---|
| viewer.estimatedLabel, workspace.overlay.xray, xray.disclaimer | Estimated 3D from a 2D X-ray — not a measured reconstruction | Примерная 3D по 2D-снимку — не измеренная реконструкция | 2D рентгенден болжолдуу 3D — … | **Safety wording**. «болжолдуу» = estimated/approximate, keeps the "not a measurement" meaning. One wording everywhere, izafet fixed | 2D рентген сүрөтү боюнча болжолдуу 3D — өлчөнгөн реконструкция эмес | changed |
| import.xray.hint | Estimated from a 2D image — not a measured reconstruction | … | 2D сүрөттөн болжолдонгон — … | Unified with the label above | 2D сүрөт боюнча болжолдуу 3D — өлчөнгөн реконструкция эмес. Диагностика үчүн эмес. | changed |
| cases.xrayFile.title, pages.cases.estimate.*, pages.dashboard.hero.continue | Estimate from X-ray | Оценка по снимку | Сүрөт боюнча баалоо | «баалоо» = assessment (clinical-sounding) | Сүрөт боюнча болжолдоо | changed |
| xray.disclaimer, landing.xray.limit, landing.xray.lead | … CBCT remains necessary | … по-прежнему нужна КЛКТ | … КНКТ … | Kyrgyz clinics use the Russian abbreviation | КЛКТ (… мурдагыдай эле КЛКТ керек) | changed |
| landing.tech.roadmap.v04 | Training pairs synthesised from CBCT | … | Окутуучу жуптар КНКТдан синтезделет | Abbreviation + case ending avoided | Окутуучу жуптар КЛКТ маалыматтарынан синтезделет; ката чыныгы КЛКТ менен салыштырылып өлчөнөт. | changed |
| xray.image.alt | Panoramic X-ray | Панорамный снимок / ОПТГ | Панорамалык рентген сүрөт | Izafet; «ОПТГ» is used by Kyrgyz clinicians, kept | Панорамалык рентген сүрөтү | changed |
| xray.params.title, archWidth, archDepth, landing.xray.steps.* | Arch shape / width / depth | Форма / ширина / глубина дуги | Дога… / Тиш катары… | Unified on «тиш догасы» (dental arch); «тиш катары» = tooth row | Тиш догасы жана сөөк / Доганын туурасы / Доганын тереңдиги; landing: Тиш догасынын … | changed |
| xray.calibrate.guides.occlusalY | Occlusal plane | Окклюзионная плоскость | Окклюзиялык тегиздик | Accepted term | Окклюзиялык тегиздик | approved |
| xray.calibrate.hints.occlusalY | where upper and lower teeth meet | где смыкаются зубы | … тиштер жабышкан жер | «жабышуу» = to stick together | үстүңкү жана астыңкы тиштер жабылган деңгээл | changed |
| xray.calibrate.guides.upperApexY / lowerApexY | Upper / lower apices | Верхушки корней | Үстүнкү / астынкы тамыр учтары | «тамыр учу» accepted; spelling | Үстүңкү / Астыңкы тамыр учтары | changed |
| xray.calibrate.hints.left | distal surface | дистальная поверхность | дисталдык бет | | дисталдык бет | approved |
| xray.params.rootScale | Root | Корень | Тамыр | | Тамыр | approved |
| xray.params.tilt | Tilt | Наклон | Жантаюу | «жантаюу» = inclination; «кыйшаюу» sounds like a defect | Жантаюу | approved |
| xray.params.boneHeight | Bone height | Высота кости | Сөөктүн бийиктиги | «альвеолярдык» not needed in a short label | Сөөктүн бийиктиги | approved |
| xray.status.present / missing / implant / crown | Present / Missing / Implant / Crown | … | Бар / Тиш жок / Имплант / Коронка | «Тиш жок» states absence only, not a diagnosis. Crown → «таажы» | Бар / Тиш жок / Имплант / Таажы | changed |
| xray.origin.model, xray.neural.*, neural.title, pages.dashboard.status.neural* | neural model / Neural estimate | нейросеть | нейрон тармак / нейрондук баалоо / нейрондук модель / нейротармак | Unified | нейрон тармагы; neural.title: Нейрон тармагы менен болжолдоо (эксперимент) | changed |
| neural.unavailable.noModel, pages.dashboard.status.notInstalled | No trained model is installed / Not installed | … | Үйрөтүлгөн модель орнотулган эмес / Орнотулган эмес | «үйрөтүлгөн» is the usual ML word | (unchanged) | approved |
| xray.neural.note | A model suggestion is … not a finding | … не заключение | … корутунду эмес | «корутунду» = clinical conclusion; «Модельдин» → «Моделдин» | Моделдин сунушу — сиздин белгилөөңүз үчүн баштапкы чекит, корутунду эмес. | changed |
| xray.neural.result.notModel / error | Annotate manually | Разметьте вручную | Колго белгилеңиз | «колго» = "into the hand"; manual = «кол менен» | Кол менен белгилеңиз. | changed |
| landing.xray.cannot.b | Position of the nerve canal | Положение нервного канала | Нерв каналынын жайгашуусу | Understood by clinicians | (unchanged) | approved |
| landing.xray.lead | estimated, personalised 3D jaw | оценочная персональная 3D-модель | болжолдуу жеке 3D жаак модели | «жеке» = private/personal; personalised = «жекелештирилген» | болжолдуу жекелештирилген 3D жаак модели | changed |
| landing.xray.title | From an ordinary X-ray to 3D | … | Кадимки рентген сүрөттөн — 3D моделге | Izafet + ablative | Кадимки рентген сүрөтүнөн — 3D моделге | changed |
| xray.words.width/depth/bone/root.* | narrower / flatter / lower / shorter … | уже / площе / ниже … | кууш / тайыз / жапыз / кыска … | RU/EN are comparatives; «тайыз» = shallow (water) | куушураак / кененирээк, жалпагыраак / тереңирээк, жапызыраак / бийигирээк, кыскараак / узунураак | changed |
| xray.words.tilt.* | crown to the midline / upright / crown to the back | … | коронкасы ортого / түз / коронкасы артка | Crown → таажы | таажысы ортого / түз / таажысы артка | changed |

## Other namespaces (`ai`, `patient`, `cases`, `pages`) — patient-facing first

| Key | EN | KG (before review) | Reviewer question / decision | Reviewed KG | Status |
|---|---|---|---|---|---|
| ai.demoLabel | AI demonstration — … No neural network inference is performed | ИИ демонстрациясы — … Нейрон тармагы иштетилбейт | «ЖИ» is the Kyrgyz abbreviation; "is not run" = «ишке киргизилбейт» | ЖИ демонстрациясы — алдын ала белгиленген же синтетикалык анатомия. Нейрон тармагы ишке киргизилбейт. | changed |
| workspace.tabs.ai, pages.dashboard.status.aiLabel | AI studio / AI module | ИИ студия / ИИ модулу | Same; izafet | ЖИ студиясы / ЖИ модулу | changed |
| ai.sections.segmentation.title | Automatic Segmentation | Автоматтык сегментация | Loan is standard in imaging | (unchanged) | approved |
| ai.sections.bone.title | Bone Separation | Сөөктү бөлүү | | (unchanged) | approved |
| patient.educational | Not a diagnosis or treatment advice | Окутуу үчүн жалпы анатомия. Бул диагноз же дарылоо боюнча кеңеш эмес … | **Safety wording**; meaning kept, «анатомиялык маалымат» reads more naturally | Окутуу үчүн жалпы анатомиялык маалымат. Бул диагноз же дарылоо боюнча кеңеш эмес — … | changed |
| patient.notes.title | Doctor's notes (demo) | Дарыгердин эскертмелери (демо) | | (unchanged) | approved |
| cases.teeth.title | Individual Teeth Exploration | Тиштерди өзүнчө изилдөө | | (unchanged) | approved |
| pages.dashboard.status.xrayLabel | X-ray → 3D | Рентген → 3D | | Рентген → 3D | approved |

## Redesign, week 1 (December 2026) — patient-facing and doctor wording

One term for the estimate everywhere: EN "Estimated 3D", RU «Примерная 3D», KG «Болжолдуу 3D».

| Key | EN | KG (before review) | Reviewer question / decision | Reviewed KG | Status |
|---|---|---|---|---|---|
| viewer.estimatedLabel | Estimated 3D from a 2D X-ray — not a measured reconstruction | 2D рентгенден болжолдуу 3D — өлчөнгөн реконструкция эмес | See X-ray section | 2D рентген сүрөтү боюнча болжолдуу 3D — өлчөнгөн реконструкция эмес | changed |
| patient.story.implant.body | an artificial root that holds a crown | {{teeth}}-тиш: … коронканы кармаган жасалма тамыр … металл болуп | Crown → таажы; "Тиш {{teeth}}" works for lists of teeth | Тиш {{teeth}}: бул жерде имплант бар — таажыны кармап турган жасалма тамыр. Моделде ал металл түсү менен көрсөтүлгөн. | changed |
| patient.story.crown.title / body | Crown — a strong cap that protects the tooth | Коронка / … бекем калпак | «калпак» is understandable; title gives both words for patients | Таажы (коронка) / Тиш {{teeth}} таажы менен капталган — таажы тишти коргогон бекем калпак. … | changed |
| patient.story.missing.body | there is no tooth here | бул жерде тиш жок | | Тиш {{teeth}}: бул жерде тиш жок, моделде да ал жер бош. … | changed |
| patient.story.snapshot.body | as if the arch were unrolled into a strip | дога тилкеге жайылгандай | «тиш догасы» for clarity | … бардык тиштер бир сүрөттө, тиш догасы тилкеге жайылгандай. … | changed |
| xray.annotate.brushLabel | Mark as: | Белгилөө: | | Белгилөө: | approved |
| xray.status.missing | Missing | Тиш жок | | Тиш жок | approved |
| workspace.view.roots | Roots | Тамырлар | | Тамырлар | approved |
| workspace.changes.title | Changes from the X-ray | Сүрөт боюнча өзгөрүүлөр | | (unchanged) | approved |
| workspace.marked.title | Marked on the X-ray | Сүрөттө белгиленген | | (unchanged) | approved |
| workspace.present.button | Present (presentation mode) | Көрсөтүү | See UI section | Презентация | changed |
| pages.settings.langSystem | System ({{name}}) | Системадагыдай ({{name}}) | | (unchanged) | approved |
| xray.neural.chip | Auto-annotation — in research | Авто-белгилөө — изилдөөдө | Hyphenated calque | Автоматтык белгилөө — изилдөөдө | changed |
| xray.fold.how | A panoramic is the dental arch unrolled into a strip… | Панорама — тилкеге жайылган тиш догасы… | | (unchanged) | approved |
| xray.fold.lower / upper / archLabel | Lower / upper arch / Which arch | Астынкы дога / Үстүнкү дога / Кайсы жаак | Spelling; label matches RU «Какая дуга» | Астыңкы дога / Үстүңкү дога / Кайсы дога | changed |

## Grammar fixes without new terms (2026-12-03)

Not listed row by row: izafet and case endings («белгилөөңүзгө», «сүрөтүңүзгө», «тамырынын
узундугу»), «Модельдин» → «Моделдин» (affix after ль), «3Dде» → «3D моделде», «учурдагы сеанс»
→ «ушул сеанс» (avoids reading «учур» as "case"), «Демо-учур» → «Демо учур», «жок болот /
жоголот» → «өчүп калат» for data cleared from memory, comparative forms in calibration text.

## Still to add

New KG keys must use the conventions table above. Feature owners add new medical terms here
when they add keys.
