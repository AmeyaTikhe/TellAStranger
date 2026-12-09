import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Tell A Stranger database...");

  // Clean existing data for clean re-seed
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.gratitudeTransaction.deleteMany();
  await prisma.credibilityHistory.deleteMany();
  await prisma.commentHeart.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.note.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  // Create initial strangers
  const user1 = await prisma.user.create({
    data: {
      id: "user-aurora",
      penName: "WinterAurora",
      country: "Norway",
      countryCode: "NO",
      authType: "GOOGLE",
      credibilityScore: 112,
      gratitudeCount: 4,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      id: "user-chai",
      penName: "MonsoonChai",
      country: "India",
      countryCode: "IN",
      authType: "PHONE",
      credibilityScore: 125,
      gratitudeCount: 8,
    },
  });

  const user3 = await prisma.user.create({
    data: {
      id: "user-cedar",
      penName: "QuietCedar",
      country: "Canada",
      countryCode: "CA",
      authType: "GOOGLE",
      credibilityScore: 106,
      gratitudeCount: 2,
    },
  });

  const user4 = await prisma.user.create({
    data: {
      id: "user-sakura",
      penName: "EveningKomorebi",
      country: "Japan",
      countryCode: "JP",
      authType: "GOOGLE",
      credibilityScore: 118,
      gratitudeCount: 6,
    },
  });

  const user5 = await prisma.user.create({
    data: {
      id: "user-fern",
      penName: "CoastalMoss",
      country: "Ireland",
      countryCode: "IE",
      authType: "PHONE",
      credibilityScore: 103,
      gratitudeCount: 1,
    },
  });

  const user6 = await prisma.user.create({
    data: {
      id: "user-savannah",
      penName: "AcaciaBreeze",
      country: "Kenya",
      countryCode: "KE",
      authType: "GOOGLE",
      credibilityScore: 109,
      gratitudeCount: 3,
    },
  });

  // Create Notes with mood colors: yellow, blue, pink, green, lavender, orange, cream
  const note1 = await prisma.note.create({
    data: {
      id: "note-1",
      authorId: user1.id,
      content:
        "It is -12°C outside tonight and pitch black by 3 PM. Sometimes the quiet here feels like a warm blanket, and sometimes it feels like being the last person left on earth. If you are having a cold or quiet night too, I brewed an extra cup of black tea in my mind for you.",
      moodColor: "blue",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3), // 3 hours ago
      commentCount: 2,
    },
  });

  const note2 = await prisma.note.create({
    data: {
      id: "note-2",
      authorId: user2.id,
      content:
        "After three years of failed entrance exams, I finally got accepted into nursing school today. I haven't told my parents yet because I want to buy sweets first and surprise them when Papa returns from his night shift. My hands are still shaking.",
      moodColor: "yellow",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 7), // 7 hours ago
      commentCount: 2,
    },
  });

  const note3 = await prisma.note.create({
    data: {
      id: "note-3",
      authorId: user3.id,
      content:
        "My grandfather used to say that forgiveness isn't about excusing someone else, it's about putting down a heavy suitcase you were never meant to carry across mountains. It took me thirty years to understand what he meant. Tonight, I finally put the suitcase down.",
      moodColor: "green",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14), // 14 hours ago
      commentCount: 1,
    },
  });

  const note4 = await prisma.note.create({
    data: {
      id: "note-4",
      authorId: user4.id,
      content:
        "There is an old station master at my train stop who bows slightly to every solitary passenger walking home late. I don't know his name, but on days when nobody spoke a kind word to me, his silent nod felt like proof that I existed.",
      moodColor: "lavender",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 22), // 22 hours ago
      commentCount: 2,
    },
  });

  const note5 = await prisma.note.create({
    data: {
      id: "note-5",
      authorId: user5.id,
      content:
        "I saw two elderly strangers share an umbrella during a sudden downpour by the docks today. Neither of them spoke a single word; they just walked in step for five blocks until the bus arrived. Small tenderness is everywhere if we don't look past it.",
      moodColor: "pink",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 30), // 30 hours ago
      commentCount: 1,
    },
  });

  const note6 = await prisma.note.create({
    data: {
      id: "note-6",
      authorId: user6.id,
      content:
        "Reminder to anyone who feels like they are running late in life: the baobab tree takes thirty years just to flower, but it shelters an entire ecosystem for centuries. Take a breath. You are not behind.",
      moodColor: "orange",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 40),
      commentCount: 1,
    },
  });

  const note7 = await prisma.note.create({
    data: {
      id: "note-7",
      authorId: user1.id,
      content:
        "To the stranger reading this on a phone in a crowded room or an empty bed: your heartbeat has kept you alive through every single heartbreak and failure so far. Give yourself credit for enduring.",
      moodColor: "cream",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 50),
      commentCount: 0,
    },
  });

  // Seed Comments strictly honoring one-time interaction:
  // Note 1 comments: user2 and user3
  const comment1 = await prisma.comment.create({
    data: {
      id: "comment-1",
      noteId: note1.id,
      authorId: user2.id,
      content:
        "Holding that cup of tea from across the world. Here in Mumbai the rain is pouring and the streets are loud, but your quiet reached me.",
      isHeartedByAuthor: true,
      heartedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    },
  });

  // Note author hearted comment 1!
  await prisma.commentHeart.create({
    data: {
      commentId: comment1.id,
      noteId: note1.id,
      noteAuthorId: user1.id,
      commentAuthorId: user2.id,
    },
  });

  await prisma.gratitudeTransaction.create({
    data: {
      userId: user2.id,
      commentId: comment1.id,
      noteId: note1.id,
      noteSnippet: "It is -12°C outside tonight...",
      points: 1,
    },
  });

  await prisma.credibilityHistory.create({
    data: {
      userId: user2.id,
      change: 3,
      reason: "Heart received on note response",
    },
  });

  await prisma.comment.create({
    data: {
      id: "comment-2",
      noteId: note1.id,
      authorId: user3.id,
      content:
        "The snow just started falling here in British Columbia. Listening to the quiet with you.",
      isHeartedByAuthor: false,
    },
  });

  // Note 2 comments: user4 and user5
  const comment3 = await prisma.comment.create({
    data: {
      id: "comment-3",
      noteId: note2.id,
      authorId: user4.id,
      content:
        "Congratulations! Your future patients are going to be so lucky to have someone with such a persistent, caring heart.",
      isHeartedByAuthor: true,
      heartedAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
    },
  });

  await prisma.commentHeart.create({
    data: {
      commentId: comment3.id,
      noteId: note2.id,
      noteAuthorId: user2.id,
      commentAuthorId: user4.id,
    },
  });

  await prisma.gratitudeTransaction.create({
    data: {
      userId: user4.id,
      commentId: comment3.id,
      noteId: note2.id,
      noteSnippet: "After three years of failed entrance exams...",
      points: 1,
    },
  });

  await prisma.comment.create({
    data: {
      id: "comment-4",
      noteId: note2.id,
      authorId: user5.id,
      content:
        "Buy the best box of sweets in town. You earned every single one of them.",
      isHeartedByAuthor: false,
    },
  });

  // Note 3 comment: user6
  await prisma.comment.create({
    data: {
      id: "comment-5",
      noteId: note3.id,
      authorId: user6.id,
      content:
        "Needed to read this tonight. Thank you for passing on your grandfather's wisdom.",
      isHeartedByAuthor: true,
      heartedAt: new Date(Date.now() - 1000 * 60 * 60 * 10),
    },
  });

  await prisma.commentHeart.create({
    data: {
      commentId: "comment-5",
      noteId: note3.id,
      noteAuthorId: user3.id,
      commentAuthorId: user6.id,
    },
  });

  await prisma.gratitudeTransaction.create({
    data: {
      userId: user6.id,
      commentId: "comment-5",
      noteId: note3.id,
      noteSnippet: "My grandfather used to say that forgiveness...",
      points: 1,
    },
  });

  // Note 4 comments: user1, user2
  await prisma.comment.create({
    data: {
      id: "comment-6",
      noteId: note4.id,
      authorId: user1.id,
      content:
        "He probably knows how much it matters, even if he never says so.",
      isHeartedByAuthor: true,
      heartedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
    },
  });

  await prisma.commentHeart.create({
    data: {
      commentId: "comment-6",
      noteId: note4.id,
      noteAuthorId: user4.id,
      commentAuthorId: user1.id,
    },
  });

  await prisma.gratitudeTransaction.create({
    data: {
      userId: user1.id,
      commentId: "comment-6",
      noteId: note4.id,
      noteSnippet: "There is an old station master at my train stop...",
      points: 1,
    },
  });

  // Notifications for user1, user2, user4, user6
  await prisma.notification.create({
    data: {
      userId: user2.id,
      type: "HEART_RECEIVED",
      title: "Someone appreciated your words",
      message:
        "The author of 'It is -12°C outside tonight...' left a heart in your gratitude jar.",
      data: JSON.stringify({ noteId: note1.id, commentId: comment1.id }),
      isRead: false,
    },
  });

  await prisma.notification.create({
    data: {
      userId: user4.id,
      type: "HEART_RECEIVED",
      title: "Someone appreciated your words",
      message:
        "The author of 'After three years of failed entrance exams...' left a heart in your gratitude jar.",
      data: JSON.stringify({ noteId: note2.id, commentId: comment3.id }),
      isRead: true,
    },
  });

  console.log("Seeding complete successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
