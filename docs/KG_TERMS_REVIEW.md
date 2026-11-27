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

## To be added by feature owners

`ai.json`, `patient.json`, `landing.json`, `pages.json`, `cases.json`, `viewer.json` — KG files
were added after the prefill and are not yet reviewed here. Add their medical terms
(segmentation, uncertainty, specialist review, explanations shown to patients — highest
priority, since patients read them directly).
