// `scripture` is set only where the theme is itself a scripture phrase or list
// (the Beatitudes, the fruits of the Spirit, Philippians 4:7). Other themes
// have no single source verse, so the reference table leaves them blank
// rather than guessing one.
export const prayerThemesCategories = [
  {
    id: "psalms",
    label: "Psalms Postures",
    eyebrow: "Foundational prayer postures",
    description: "The six foundational postures of biblical prayer drawn from the Psalms — praise, lament, thanksgiving, trust, confession, and petition.",
    tone: "blue",
    themes: [
      { title: "Praise", description: "Pure adoration of God for who he is, before any request." },
      { title: "Lament", description: "Honest grief and complaint brought openly before God." },
      { title: "Thanksgiving", description: "Named gratitude for specific gifts received." },
      { title: "Trust", description: "Faith declared in the dark, when evidence feels thin." },
      { title: "Confession", description: "Honest accounting that opens the door to healing." },
      { title: "Petition", description: "Bringing a specific need before the Father who listens." },
    ],
  },
  {
    id: "beatitudes",
    label: "The Beatitudes",
    eyebrow: "Matthew 5 · The Sermon on the Mount",
    description: "Eight blessings from the Sermon on the Mount, each revealing the character of kingdom citizens and opening a window into God's upside-down economy.",
    tone: "gold",
    themes: [
      { title: "Poor in Spirit", scripture: "Matthew 5:3", description: "The open-handed poverty that receives the kingdom." },
      { title: "Those Who Mourn", scripture: "Matthew 5:4", description: "Grief that does not pretend, met by the God who comforts." },
      { title: "The Meek", scripture: "Matthew 5:5", description: "Strength under authority that does not need to prove itself." },
      { title: "Hunger for Righteousness", scripture: "Matthew 5:6", description: "Holy ache for things to be made right — in me first." },
      { title: "The Merciful", scripture: "Matthew 5:7", description: "Giving what you have received — without calculation." },
      { title: "Pure in Heart", scripture: "Matthew 5:8", description: "Undivided motivation that sees God clearly." },
      { title: "Peacemakers", scripture: "Matthew 5:9", description: "Active reconciliation that earns the name 'children of God.'" },
      { title: "Persecuted for Righteousness", scripture: "Matthew 5:10", description: "Faithfulness that holds when it costs something real." },
    ],
  },
  {
    id: "fruits",
    label: "Fruits of the Spirit",
    eyebrow: "Galatians 5:22–23",
    description: "Nine qualities describing the character of a life shaped by the Holy Spirit — not manufactured by effort but grown through surrender.",
    tone: "green",
    themes: [
      { title: "Love", scripture: "Galatians 5:22–23", description: "Unconditional giving that holds on when it costs." },
      { title: "Joy", scripture: "Galatians 5:22–23", description: "Deep settled goodness underneath sorrow, not dependent on outcomes." },
      { title: "Peace", scripture: "Galatians 5:22–23", description: "The presence that guards heart and mind beyond circumstances." },
      { title: "Patience", scripture: "Galatians 5:22–23", description: "Strength that holds tension without discharging it prematurely." },
      { title: "Kindness", scripture: "Galatians 5:22–23", description: "Practical love that notices and acts on what others need." },
      { title: "Goodness", scripture: "Galatians 5:22–23", description: "Genuine virtue that flows from encounter with God." },
      { title: "Faithfulness", scripture: "Galatians 5:22–23", description: "Reliable love in small unseen moments, day after day." },
      { title: "Gentleness", scripture: "Galatians 5:22–23", description: "Power that has learned how to hold what is fragile." },
      { title: "Self-Control", scripture: "Galatians 5:22–23", description: "Freedom from compulsion that chooses what is good." },
    ],
  },
  {
    id: "seasons",
    label: "Life Seasons",
    eyebrow: "Prayers for hard places",
    description: "Prayer themes for specific seasons of lived experience — grief, anxiety, loneliness, healing, waiting, and transition. For when abstract theology feels distant.",
    tone: "violet",
    themes: [
      { title: "Grief and Loss", description: "Bringing what was broken to the God who mourns with us." },
      { title: "Anxiety and Fear", description: "Releasing what you cannot control to the One who holds it." },
      { title: "Loneliness", description: "The ache that persists in a room full of people, met by Presence." },
      { title: "Healing", description: "Inviting the restorative touch of the God who heals." },
      { title: "Waiting", description: "Learning to wait well when the movement is hidden." },
      { title: "Transition and Change", description: "Being held in the between-place when the ground shifts." },
    ],
  },
  {
    id: "formation",
    label: "Spiritual Formation",
    eyebrow: "The inner journey",
    description: "Six themes for the inner journey of formation: surrender, identity, calling, renewal, silence, and intercession — for those seeking to be shaped more deeply.",
    tone: "gold",
    themes: [
      { title: "Surrender", description: "Releasing what you hold too tightly into better hands." },
      { title: "Identity in God", description: "Anchoring the self in what God says rather than what the world assigns." },
      { title: "Calling and Purpose", description: "Seeking the purpose woven into how you were made." },
      { title: "Renewal", description: "Opening to transformation you cannot produce by effort alone." },
      { title: "Silence and Presence", description: "The unhurried being-with-God that needs no agenda." },
      { title: "Intercession", description: "Standing before God on behalf of others." },
    ],
  },
  {
    id: "core-spiritual",
    label: "Core Spiritual Themes",
    eyebrow: "Foundational orientations of faith",
    description: "Seven foundational postures of the believing life — faith, trust, obedience, peace, guidance, patience, and surrender. The backbone of a settled spiritual life.",
    tone: "gold",
    themes: [
      { title: "Faith Without Fear", description: "Confidence in God's presence when fear would have its own way." },
      { title: "Trust Over Control", description: "Releasing what we cannot manage into the hands of the One who can." },
      { title: "Obedience With Ease", description: "Following God's lead without resistance, because love is the soil." },
      { title: "Peace That Passes Understanding", scripture: "Philippians 4:7", description: "Calm beyond circumstance — not the absence of trouble but the presence of God." },
      { title: "Guidance & Discernment", description: "Wisdom for the path; the ability to tell God's voice from our own." },
      { title: "Patience & Timing", description: "Waiting in God's season when our timing argues for now." },
      { title: "Surrender With Strength", description: "Yielding without losing self — the strongest act of trust." },
    ],
  },
];

export const prayerTextByTitle = {
  "Praise": [
    "Lord, I praise you not for what you give but for who you are. Let adoration rise in me beyond my circumstances — pure, unearned, without an agenda. You are worthy before I ask for anything.",
    "Father, when my soul is too dry for song, remind me of your faithfulness in seasons past. Let memory become fuel for worship again. You have not changed; let my praise find that foundation.",
    "Holy God, even the heavens declare your glory without words. Teach me that kind of praise — flowing from encounter, not performance. Let me be undone by what you are before I bring you what I need.",
  ],
  "Lament": [
    "Lord, I bring my grief to you without dressing it up. Something was broken, something was lost, something did not go the way it should have. I do not understand this, and I need you to hear that first.",
    "Father, the psalmists cried out from honest anguish without apology. Give me that same permission. I am not abandoning faith by naming what hurts — I am trusting you with the truth of my experience.",
    "Holy God, hold me in this darkness. I do not ask for explanation yet; I ask for presence. Come near to the brokenhearted. I believe you are here even when you feel distant.",
  ],
  "Thanksgiving": [
    "Lord, I name what I received today: breath, light, the people who stayed, the ordinary mercies I almost missed. Thank you for the gifts I walk past because I am hunting for more.",
    "Father, gratitude is an act of memory. Help me remember your goodness when anxiety tries to rewrite history. Let the record of your faithfulness be my anchor in uncertain times.",
    "Holy God, I do not yet have everything I prayed for. But I have what I needed. I have you. Teach me to hold that abundance before I calculate what is still missing.",
  ],
  "Trust": [
    "Lord, I do not understand this season. But you have been faithful before, and you are faithful now. I choose to lean into that even when the evidence feels thin.",
    "Father, trust is not certainty — it is moving toward you when I cannot see clearly. Teach me that kind of walking: one step, not a plan. With you, I can bear not knowing what comes next.",
    "Holy God, the valley of the shadow is your territory too. You do not promise a path without shadow — you promise your presence in it. That is enough to keep walking.",
  ],
  "Confession": [
    "Lord, I bring what I have done and what has been done in me. I do not want to hide it. Speak the truth over me — not to condemn, but to free. Let honest naming become the beginning of healing.",
    "Father, I confess not only action but the patterns beneath action: the fear that drove it, the wound that shaped it, the lie I believed that made it feel necessary. Meet me at the root.",
    "Holy God, your word says you are faithful and just to forgive and cleanse. I receive that now — not as a formula, but as a covenant promise. Clean what has grown foul in me. I give you all of it.",
  ],
  "Petition": [
    "Lord, I come to you with a specific need. Not because prayer is a vending machine, but because you are a Father who listens. I bring what I have no power to provide myself.",
    "Father, teach me to hold my requests with open hands — presenting them honestly, trusting your answer, resting in your wisdom even when your answer differs from my ask.",
    "Holy God, you know what I need before I ask. But you tell me to ask — because prayer is a relationship, not a transaction. I am here. I need you. I trust you with what I cannot control.",
  ],
  "Poor in Spirit": [
    "Lord, I come to you with empty hands. The blessed poverty you describe is not lack — it is honesty about dependence. I do not come with achievements; I come with need. The kingdom belongs to those who know this.",
    "Father, 'poor in spirit' means I am not self-sufficient in the things that matter. Teach me to receive my spiritual smallness without shame. It is the posture from which the kingdom opens.",
    "Holy God, I confess the moments I came to you full of my own competence. Strip me of that pretense. I want the poverty of spirit that keeps my hands open and my heart teachable.",
  ],
  "Those Who Mourn": [
    "Lord, I bring my grief to you. You said those who mourn will be comforted — and I take you at that word. This pain is real and I am not pretending otherwise. Come now, as the God who comforts.",
    "Father, mourning includes grief over sin, over loss, over broken places in the world that you also grieve. Let me mourn with you rather than around you. Let holy sorrow become holy comfort.",
    "Holy God, the world urges me to suppress what hurts. You invite me to mourn and receive comfort. I accept that invitation now. Be the comfort that no human presence fully provides.",
  ],
  "The Meek": [
    "Lord, meekness is not weakness — it is strength under authority. Give me the power that does not need to prove itself: the courage to act without force and the security to yield without collapse.",
    "Father, the meek inherit the earth not because they retreat but because they are rooted. Root me so deeply in you that I do not need dominance to feel secure. Let gentleness be a form of courage in me.",
    "Holy God, Jesus was meek and lowly in heart, and he was also Lord. Teach me that integration: full authority held with full gentleness. Let me be a person of power who does not weaponize it.",
  ],
  "Hunger for Righteousness": [
    "Lord, give me the kind of hunger for what is right that does not settle. Not the hunger of self-righteous correction, but the holy ache for things to be made right — in me first, then in the world.",
    "Father, when I grow satisfied with spiritual status quo, disturb me. Let holy dissatisfaction drive me toward you and toward justice. May I never be content with less than what your kingdom holds.",
    "Holy God, you said those who hunger and thirst will be filled. I bring my hunger honestly — the unfulfilled longing for a world made right, a self made whole. Feed this hunger with yourself.",
  ],
  "The Merciful": [
    "Lord, I have received mercy I did not deserve. Teach me to give what I have been given. Where I am tempted to hold back, remind me what was extended to me at my worst.",
    "Father, mercy requires strength, not just sentiment — the active choice to not return harm for harm. Give me that strength. Let me carry your mercy toward others the way you have carried it toward me.",
    "Holy God, to the merciful you show mercy. I want to receive your mercy deeply enough that it overflows. Let what I have received transform how I treat the people before me today.",
  ],
  "Pure in Heart": [
    "Lord, purify my motives. So much of what I do is mixed — some love, some fear, some performance. Search me and clean what is contaminated. I want to want the right things for the right reasons.",
    "Father, a pure heart is not a perfect heart — it is an undivided one. Teach me to bring my whole self before you without hiding parts. Wholeness of heart is what you are after.",
    "Holy God, those who are pure in heart shall see you. Give me that clarity of vision. Strip away what obscures you. I want to see you as you are, not as my assumptions have shaped you.",
  ],
  "Peacemakers": [
    "Lord, make me a person who reconciles rather than retaliates, who builds bridges rather than walls. Give me the courage that peace requires — it is not passive, and it costs something real.",
    "Father, I was called a child of God when I make peace. Let that identity move me. Let me be known not for creating distance but for closing it wherever love allows.",
    "Holy God, the world produces conflict naturally. Your kingdom produces peace. Teach me to bring your kingdom into every room I enter — by listening more than speaking and forgiving faster than blaming.",
  ],
  "Persecuted for Righteousness": [
    "Lord, give me the courage to remain faithful when faithfulness costs me something. Teach me to hold steady under pressure, knowing that you see and you are near.",
    "Father, the persecution of the righteous is the evidence that something real is happening. Where my faith costs nothing, teach me deeper faithfulness. Where it is costly, give me your sufficient grace.",
    "Holy God, those who suffer for righteousness belong to the kingdom of heaven. Let that identity be my foundation when circumstances argue against it. I am yours; that does not change when the pressure rises.",
  ],
  "Love": [
    "Lord, fill me with the love that gives freely, serves without calculating, and holds on when it costs. Not the love that comes easily but the love that is a choice made in faithfulness.",
    "Father, your love was the first love — before I was loveable, before I had done anything worth loving. Let that origin story reshape how I love: others first, regardless of return.",
    "Holy God, love suffers long and is kind. Produce in me the patience of love that does not collapse under pressure and the kindness that does not demand to be recognized.",
  ],
  "Joy": [
    "Lord, restore joy where circumstances have worn it down. Teach me that joy is not the absence of sorrow — it is the deep settled goodness underneath sorrow that does not depend on outcomes.",
    "Father, the joy of the Lord is my strength. When I am running on empty, let your joy be the reserve I draw from — the inexhaustible gladness that does not come from my day going well.",
    "Holy God, you delight in your creation and in your people. Give me glimpses of that delight today. Let joy break through the ordinary and remind me that goodness is real.",
  ],
  "Peace": [
    "Lord, let your peace that passes understanding guard my heart and mind. Where anxiety has taken up residence, I invite your peace to stand guard instead. Let your peace be deeper than my circumstances.",
    "Father, you are the God of peace. Let that be more than a title — let it be a reality I experience. Still the storms within me the way you stilled the sea.",
    "Holy God, peace is not the resolution of all conflict — it is the presence that remains in the midst of it. Give me that kind of peace: not the world's version, but the kind only you can give.",
  ],
  "Patience": [
    "Lord, grow patience in me that is not just suppression but genuine strength. Teach me to hold tension without discharging it prematurely. Let love be slow where I tend to be fast.",
    "Father, you are slow to anger and abounding in love. Let me share that quality. Where I have rushed, demanded, or grown bitter waiting, give me the grace to begin again with you.",
    "Holy God, patience is a fruit of the Spirit — which means I cannot manufacture it through willpower alone. Cultivate it in me. Let the seasons of waiting produce something I could not grow in ease.",
  ],
  "Kindness": [
    "Lord, give me genuine kindness that notices what others need before being asked. Let it not be performance but a natural expression of a heart that has received your kindness.",
    "Father, kindness is practical love — it does something. Teach me to act on what I notice, to speak what will help, and to give what I have to those who need it.",
    "Holy God, your kindness leads us to repentance. Let my kindness carry that same quality — not soft tolerance but a warmth that draws people toward what is true and good.",
  ],
  "Goodness": [
    "Lord, let your goodness be manifest through my life — not moral performance, but genuine virtue that flows from an encounter with you. Make me good, not just careful.",
    "Father, goodness includes righteous action. Give me the courage to do what is right when it is inconvenient, costly, or unnoticed. Let doing good be its own reward.",
    "Holy God, you are good and do good. Let me be an extension of that goodness into the specific spaces where you have placed me today.",
  ],
  "Faithfulness": [
    "Lord, grow faithfulness in me that is not dependent on conditions. Let me be the same in the small unseen moments as I would be if someone were watching.",
    "Father, faithful is how you describe yourself — your mercies are new every morning. Let that same reliable quality be formed in me through years of showing up, keeping promises, and not departing.",
    "Holy God, well done, good and faithful servant. Let that be the summary of my days — not brilliant, not impressive, but faithful. Give me the character of steady love in small things.",
  ],
  "Gentleness": [
    "Lord, give me the gentleness of the fruit rather than the fragility of the weak. Gentleness is power that has learned how to hold. Give me the strength that handles others with care.",
    "Father, Jesus was gentle and lowly in heart — and he was also Lord of all. Teach me that integration. Let me be a person who can be trusted with someone's vulnerable place.",
    "Holy God, let gentleness be the first impression I give to the people who are already bruised. A bruised reed you do not break. Let me be that kind of presence.",
  ],
  "Self-Control": [
    "Lord, give me the ability to govern my own soul — to pause before reacting, choose what is good over what is easy, and remain faithful to my commitments when feeling does not support it.",
    "Father, self-control is not self-denial as punishment — it is freedom from compulsion. Teach me the kind of mastery that says no to lesser things so that I am available to greater ones.",
    "Holy God, the body, the tongue, the imagination — these require governance. Give me your Spirit as the source of that governance, since willpower alone runs out. Let your strength be my self-control.",
  ],
  "Grief and Loss": [
    "Lord, something that mattered is gone. I need you to know that. I am not asking for explanation — I am asking for your presence in the place where presence is all that helps.",
    "Father, grief is love with nowhere to go. Receive the love I have that can no longer reach what it lost. Let the ache itself become a prayer you hold.",
    "Holy God, you wept at Lazarus's tomb — not because you lacked power, but because you are present in loss. Be present in mine. Cry with me before you call me forward.",
  ],
  "Anxiety and Fear": [
    "Lord, I am anxious. I am turning this thing over and over and I cannot put it down. Take it from me — not by removing the situation, but by being bigger than it in my experience right now.",
    "Father, perfect love casts out fear. Let your love be that — perfect enough to reach the place where fear has taken root. Replace the lie that I am alone with the truth that I am held.",
    "Holy God, be my one thing at a time. Teach me the next faithful step without requiring a view of the whole path. I can do the next thing if I do not have to carry all the things at once.",
  ],
  "Loneliness": [
    "Lord, I am lonely. Not just alone — lonely. The kind that persists in a room full of people. Meet me here, in the place that no human presence fully fills. You promised never to leave.",
    "Father, you saw that it was not good for the human to be alone, and you are also the one who calls us to solitude. Teach me the difference between the loneliness I need to bring you and the aloneness that can be a gift.",
    "Holy God, I belong to you before I belong to anyone else. Let that identity hold me when relationships cannot. I am not unclaimed. I am yours.",
  ],
  "Healing": [
    "Lord, I need healing. Physical, emotional, relational — the kind I cannot produce through effort or time alone. I bring my body and my story to the One whose touch has always been clean and restorative.",
    "Father, you are the God who heals. Let that be real to me, not just historical. What you did in the Gospels described who you are, not only what you once did. I invite your healing presence now.",
    "Holy God, whether healing comes suddenly or slowly or differently than I asked — teach me to remain with you through all of it. Let the journey toward healing deepen my trust whether or not the outcome looks like what I prayed.",
  ],
  "Waiting": [
    "Lord, I am waiting. Teach me to wait well — not passively, not frantically, but in the posture of genuine trust that you are at work even when I cannot see movement.",
    "Father, those who wait on the Lord renew their strength. I am tired of waiting. Let me find renewal in the waiting itself rather than spending the waiting resisting it.",
    "Holy God, your timing is not my timing. Give me the humility to trust your schedule without demanding mine. And let the waiting form in me what only waiting can form.",
  ],
  "Transition and Change": [
    "Lord, the ground beneath me has shifted. What was familiar is no longer certain. I do not yet know the shape of what comes next. Hold me in the between place.",
    "Father, you are the same yesterday, today, and forever. When everything else is in motion, let your unchanging nature be my anchor. I can withstand change when I am fixed to the One who does not change.",
    "Holy God, every ending contains the seed of a beginning you are already preparing. Give me the courage to release what was and the faith to walk toward what is not yet visible.",
  ],
  "Surrender": [
    "Lord, I surrender what I have been holding too tightly — the outcome I have been managing, the story I have been protecting, the life I have been orchestrating. It is yours. I return what was never fully mine.",
    "Father, surrender is not defeat — it is the highest act of faith. I am choosing to trust you with the things I most fear losing. Take them. I do not know how to hold them well; you do.",
    "Holy God, teach me the rhythm of daily surrender. Not the crisis surrender of the desperate, but the quiet practiced release of the one who has learned that your hands are better than mine.",
  ],
  "Identity in God": [
    "Lord, let my identity be anchored in who you say I am: beloved, chosen, made, known. When the world offers definitions that conflict with yours, give me the discernment to choose yours.",
    "Father, I am named before I am useful. I am loved before I am worthy. Let that foundation be the ground I return to when performance, comparison, or failure threaten to redefine me.",
    "Holy God, I am yours. That is the first and truest fact about me. Let me live from that truth rather than toward it. I do not need to earn my place; I already have one.",
  ],
  "Calling and Purpose": [
    "Lord, what have you made me for? Teach me to hold the question with genuine openness, without forcing an answer too quickly or avoiding it out of fear. I want to know.",
    "Father, calling is not only what I do but who I become. Shape me toward your purpose for my life — the large callings and the small ones, the visible ones and the ones no one will see but you.",
    "Holy God, you prepared good works in advance for me to walk in. Let me find them — not by striving but by remaining close to you. What you call me to is also what I am made for.",
  ],
  "Renewal": [
    "Lord, renew me. The image of God in me has grown dim with neglect and distortion. Restore what was always there. I want to reflect you more clearly — not for applause but because it is who I am meant to be.",
    "Father, be transformed by the renewing of your mind. Let that renewal begin today. Replace the patterns that diminish life with perceptions and responses shaped by your truth and your Spirit.",
    "Holy God, inner renewal is not something I achieve — it is something I consent to. I open myself to your transforming work. Do in me what I cannot do for myself.",
  ],
  "Silence and Presence": [
    "Lord, I am here. Not with a list. Not in crisis. Simply here. Teach me the prayer of presence — the unhurried being-with-you that does not need to produce anything to count.",
    "Father, be still and know that I am God. Give me the capacity to stop. In the silence, let me find what noise has been covering. Let your voice find room it has not had in a long time.",
    "Holy God, you are in the still small voice as much as you are in the fire. Cultivate in me the quietness that can hear you. Let stillness become a home I return to rather than a place I visit.",
  ],
  "Intercession": [
    "Lord, I stand before you on behalf of the ones I love. I bring their names, their needs, their wounds, their futures. I cannot fix what they carry — but you can. I present them to you with the hope that prayer reaches where I cannot.",
    "Father, intercession is the act of holding someone before you until something moves. Give me the perseverance and the faith to remain in prayer for others without demanding my timetable.",
    "Holy God, the Spirit intercedes for us with groanings too deep for words. Let me be a vessel of that intercession in the world. Use my prayers — however imperfect — as part of your work in the people I carry.",
  ],
  "Faith Without Fear": [
    "Lord, I confess the fears that have driven my decisions. Where I have called caution by one name and fear by another, expose the difference and free me to act in faith.",
    "Father, you have not given me a spirit of fear, but of power, love, and a sound mind. Replace anxious vigilance with confident trust. Let me walk forward today as one who knows you are present.",
    "Holy God, do not be afraid; only believe. Speak that word into the places where my courage has gone quiet. Restore the faith that acts even when the outcome is not yet visible.",
  ],
  "Trust Over Control": [
    "Lord, I lay down the illusion that I am holding everything together. You are. Forgive my exhausting attempts to manage what is yours, and teach me the rest of genuine trust.",
    "Father, where I have tried to engineer outcomes, soften my grip. Let me trust you with my whole heart rather than leaning only on my own understanding.",
    "Holy God, I name the situations I have been carrying as if they depended on me alone. I place each one in your hands today. Direct my paths as I trust and submit to you.",
  ],
  "Obedience With Ease": [
    "Lord, your yoke is easy and your burden is light. Where I have made obedience heavy by resisting, align my heart with yours so that following becomes natural rather than forced.",
    "Father, let love be the engine of my obedience. I do not want to obey from fear, performance, or guilt. Teach me the obedience that flows from delight in you.",
    "Holy God, give me the quick yes — the immediate, uncomplicated obedience of one who trusts the goodness of the One who is asking. Soften my resistance and clarify your voice.",
  ],
  "Peace That Passes Understanding": [
    "Lord, I bring my anxious thoughts to you in prayer, with thanksgiving. Guard my heart and mind with the peace that passes understanding, even though my situation has not yet changed.",
    "Father, the world's peace is fragile and conditional. Yours is not. Let your peace settle over me now — deeper than reassurance, deeper than control, deeper than circumstance.",
    "Holy God, where the storm is loud, speak peace. Where my mind is racing, still it. Let me know experientially that you are with me, and let that knowing be my rest.",
  ],
  "Guidance & Discernment": [
    "Lord, if any of us lacks wisdom, let us ask of God who gives generously without reproach. I ask now. Give me wisdom for the decision before me and the situation around me.",
    "Father, you have promised to instruct and teach me in the way I should go. Make your way clear. Quiet the voices that confuse me, and let your voice be the one I follow.",
    "Holy God, guard me from confusing my preferences with your leading. Give me genuine discernment — the ability to tell your voice from my own, and your timing from my impatience.",
  ],
  "Patience & Timing": [
    "Lord, teach me to wait without growing bitter and to move without running ahead. Let my timing align with yours rather than with my impatience.",
    "Father, you have made everything beautiful in its time. Where I am tempted to manufacture what is not yet ready, give me peace in the waiting and trust in the unseen work.",
    "Holy God, wait on the Lord; be of good courage, and he shall strengthen your heart. Strengthen mine. Let me wait actively — in faith, not in passivity — until your timing becomes clear.",
  ],
  "Surrender With Strength": [
    "Lord, not my will, but yours be done. I yield the outcomes I have been negotiating with you. Take them. I trust your love for me more than I trust my plan for me.",
    "Father, I present my body, soul, and spirit as a living sacrifice. Surrender is not weakness — it is the strongest act of trust I can offer you. Receive it now.",
    "Holy God, where I have confused surrender with self-erasure, teach me the difference. To surrender to you is to become more myself, not less. Let me yield without losing who you made me to be.",
  ],
};

export function getRandomPrayerTheme() {
  const all = prayerThemesCategories.flatMap((cat) =>
    cat.themes.map((theme) => ({
      title: theme.title,
      category: cat.label,
      prayers: prayerTextByTitle[theme.title] || [],
    }))
  );
  return all[Math.floor(Math.random() * all.length)];
}
