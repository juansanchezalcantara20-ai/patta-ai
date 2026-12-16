# Evidence matrix

Rendered from `src/data/evidence.ts` and `src/data/references.ts` (English text). The matrix separates what the cited literature supports from what this app can claim. The same content is shown on the in-app "Limitations and scientific foundations" page.

> ReMotion AI is experimental and is not a medical device. Nothing below is evidence about the accuracy of this app: it has not been compared against goniometry, inclinometry or marker-based motion capture, and no study with real subjects has been run.

## 1. Matrix

| Topic | Exercises | Indicators | What the literature supports | Limit of this app | Sources |
|---|---|---|---|---|---|
| Therapeutic exercise after lateral sprain | all | adherence, reps, sets | Guidelines recommend exercise-based rehabilitation, preferably supervised, and early functional mobilisation. | The app logs practice; it does not select, dose or progress exercises. | martin2021, vuurberg2018, doherty2017, bleakley2010 |
| Weight-bearing dorsiflexion (knee-to-wall) | knee_to_wall | shank_incl | The weight-bearing lunge measured with tape or inclinometer shows high intra- and inter-rater reliability. | That reliability belongs to clinical instruments, not to this camera estimate, which has not been compared against them. | bennell1998, konor2012 |
| Balance and postural control | balance_double, balance_single, weight_shift, reach | hold time, sway_x | Balance training is associated with better function and dynamic balance in chronic instability; SEBT is a reliable dynamic postural-control test. | Visual trunk sway is not centre of pressure; SEBT reach distance is not measured. | guo2024, hertel2019, gribble2012, doherty2017 |
| Strengthening and neuromuscular training | resisted_\*, heel_raise_\*, toe_raise, step_\* | reps, amplitude, tempo, consistency | Strength and sensorimotor control are among the domains assessed and trained after a sprain. | A camera measures no force, load, band resistance or muscle activation. | martin2021, doherty2017, su2024, smith2021 |
| Monocular pose estimation for 2D kinematics | all measured | all angular signals | In sagittal view, studies with other models report mean errors of several degrees (e.g. 7.4° at the ankle with OpenPose during gait). | Markerless joint angles do not yet reach clinical accuracy; ankle and foot are the weakest regions. Hence relative changes and capture quality are reported. | stenum2021, wade2022, lafayette2023, bazarevsky2020 |
| Joint conventions | all measured | angle definitions | The ISB defines 3D joint coordinate systems for reporting motion. | The app's signals are 2D geometric image-plane angles, not ISB angles. | wu2002 |
| Inversion / eversion | inversion, eversion, resisted_inversion, resisted_eversion | foot_frontal (experimental) | Evertor and invertor control is relevant in lateral instability. | Rearfoot motion is not reliably measurable with 33 body landmarks: kept experimental, manual logging recommended. | hertel2019, martin2021 |
| Temporal filtering | all measured | filtered vs raw signal | The 1€ filter reduces jitter at low speed with little lag at high speed. | Every filter attenuates peaks somewhat; raw data are kept alongside filtered data. | casiez2012 |

## 2. References

| id | Citation | DOI / URL | Verified | Note |
|---|---|---|---|---|
| `martin2021` | Martin RL, Davenport TE, Fraser JJ, et al. Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains Revision 2021. J Orthop Sports Phys Ther. 2021;51(4):CPG1-CPG80. | doi:10.2519/jospt.2021.0302 · https://pubmed.ncbi.nlm.nih.gov/33789434/ | yes | — |
| `vuurberg2018` | Vuurberg G, Hoorntje A, Wink LM, et al. Diagnosis, treatment and prevention of ankle sprains: update of an evidence-based clinical guideline. Br J Sports Med. 2018;52(15):956. | doi:10.1136/bjsports-2017-098106 | yes | — |
| `delahunt2018` | Delahunt E, Bleakley CM, Bossard DS, et al. Clinical assessment of acute lateral ankle sprain injuries (ROAST): 2019 consensus statement and recommendations of the International Ankle Consortium. Br J Sports Med. 2018;52(20):1304-1310. | doi:10.1136/bjsports-2017-098885 | yes | — |
| `doherty2017` | Doherty C, Bleakley C, Delahunt E, Holden S. Treatment and prevention of acute and recurrent ankle sprain: an overview of systematic reviews with meta-analysis. Br J Sports Med. 2017;51(2):113-125. | doi:10.1136/bjsports-2016-096178 | yes | — |
| `hertel2019` | Hertel J, Corbett RO. An Updated Model of Chronic Ankle Instability. J Athl Train. 2019;54(6):572-588. | doi:10.4085/1062-6050-344-18 | yes | — |
| `gribble2016` | Gribble PA, Bleakley CM, Caulfield BM, et al. Evidence review for the 2016 International Ankle Consortium consensus statement on the prevalence, impact and long-term consequences of lateral ankle sprains. Br J Sports Med. 2016;50(24):1496-1505. | doi:10.1136/bjsports-2016-096189 | yes | — |
| `bennell1998` | Bennell KL, Talbot RC, Wajswelner H, Techovanich W, Kelly DH, Hall AJ. Intra-rater and inter-rater reliability of a weight-bearing lunge measure of ankle dorsiflexion. Aust J Physiother. 1998;44(3):175-180. | doi:10.1016/S0004-9514(14)60377-9 | yes | — |
| `konor2012` | Konor MM, Morton S, Eckerson JM, Grindstaff TL. Reliability of three measures of ankle dorsiflexion range of motion. Int J Sports Phys Ther. 2012;7(3):279-287. PMID 22666642. | https://pubmed.ncbi.nlm.nih.gov/22666642/ | yes | — |
| `bazarevsky2020` | Bazarevsky V, Grishchenko I, Raveendran K, Zhu T, Zhang F, Grundmann M. BlazePose: On-device Real-time Body Pose tracking. arXiv:2006.10204. 2020. | https://arxiv.org/abs/2006.10204 | yes | — |
| `casiez2012` | Casiez G, Roussel N, Vogel D. 1€ Filter: A Simple Speed-based Low-pass Filter for Noisy Input in Interactive Systems. Proc CHI 2012:2527-2530. | doi:10.1145/2207676.2208639 | yes | — |
| `gribble2012` | Gribble PA, Hertel J, Plisky P. Using the Star Excursion Balance Test to assess dynamic postural-control deficits and outcomes in lower extremity injury: a literature and systematic review. J Athl Train. 2012;47(3):339-357. | doi:10.4085/1062-6050-47.3.08 | yes | — |
| `stenum2021` | Stenum J, Rossi C, Roemmich RT. Two-dimensional video-based analysis of human gait using pose estimation. PLoS Comput Biol. 2021;17(4):e1008935. | doi:10.1371/journal.pcbi.1008935 | yes | — |
| `wu2002` | Wu G, Siegler S, Allard P, et al. ISB recommendation on definitions of joint coordinate system of various joints for the reporting of human joint motion—part I: ankle, hip, and spine. J Biomech. 2002;35(4):543-548. | doi:10.1016/S0021-9290(01)00222-6 | yes | — |
| `wade2022` | Wade L, Needham L, McGuigan P, Bilzon J. Applications and limitations of current markerless motion capture methods for clinical gait biomechanics. PeerJ. 2022;10:e12995. | doi:10.7717/peerj.12995 | yes | — |
| `washabaugh2022` | Washabaugh EP, Shanmugam TA, Ranganathan R, Krishnan C. Comparing the accuracy of open-source pose estimation methods for measuring gait kinematics. Gait Posture. 2022:188-195. | — | partial | Authors, journal, year and pages confirmed; volume and DOI could not be verified, and its findings are not cited here. |
| `smith2021` | Smith MD, Vicenzino B, Bahr R, et al. Return to sport decisions after an acute lateral ankle sprain injury: introducing the PAASS framework—an international multidisciplinary consensus. Br J Sports Med. 2021;55(22):1270-1276. | doi:10.1136/bjsports-2021-104087 | yes | — |
| `bleakley2010` | Bleakley CM, O'Connor SR, Tully MA, et al. Effect of accelerated rehabilitation on function after ankle sprain: randomised controlled trial. BMJ. 2010;340:c1964. | doi:10.1136/bmj.c1964 | yes | — |
| `guo2024` | Guo Y, Cheng T, Yang Z, Huang Y, Li M, Wang T. A systematic review and meta-analysis of balance training in patients with chronic ankle instability. Syst Rev. 2024;13. | doi:10.1186/s13643-024-02455-x | partial | Article number not verified. |
| `su2024` | Su Y, Li W, Pan C, Shi Y. Effects of combination of strength and balance training on postural control and functionality in people with chronic ankle instability: a systematic review and meta analysis. BMC Sports Sci Med Rehabil. 2024;16:79. | doi:10.1186/s13102-024-00845-1 | partial | Bibliographic record confirmed; direction of effects not confirmed from full text, so no effect is claimed here. |
| `lafayette2023` | Lafayette TBG, et al. Validation of Angle Estimation Based on Body Tracking Data from RGB-D and RGB Cameras for Biomechanical Assessment. Sensors. 2023;23(1):3. | doi:10.3390/s23010003 | partial | Record confirmed via search listings; full text not read. |

`delahunt2018`, `gribble2016` and `washabaugh2022` are listed in the bibliography but are not linked from any evidence row or exercise.

## 3. Verification status

References were checked against PubMed and publisher search records in December 2026, not by reading every full text. `verified: yes` means the bibliographic record (authors, title, journal, year, identifiers) matched a record found that way. Items marked `partial` have a detail that could not be confirmed; the note column says which one, and for those items no finding beyond what the note allows is relied on. The "supports" column is a short paraphrase written during development and should be re-checked against the full texts before any clinical or academic use.

## 4. How to update

Edit `src/data/references.ts` (set `verified` honestly and add a `note` for anything unconfirmed) and `src/data/evidence.ts`, then update this file to match.
