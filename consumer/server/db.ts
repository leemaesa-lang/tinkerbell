import { and, count, desc, eq, gt, inArray, isNull, lt, ne, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { consumerSubscriptions, dashboardEvents, InsertMediaFile, InsertUser, mediaFiles, membershipPayments, membershipSubscriptions, partnerApplications, partnerSettlements, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch {
      console.warn("[Database] Failed to initialize database client.");
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  values.lastSignedIn ??= new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function createMediaFile(input: InsertMediaFile) {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const result = await db.insert(mediaFiles).values(input);
  const id = Number(result[0].insertId);
  const rows = await db.select().from(mediaFiles).where(eq(mediaFiles.id, id)).limit(1);
  return rows[0];
}

export async function listMediaFilesByOwner(ownerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(mediaFiles).where(eq(mediaFiles.ownerId, ownerId)).orderBy(desc(mediaFiles.createdAt));
}

export async function createDashboardEvent(input: typeof dashboardEvents.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  await db.insert(dashboardEvents).values(input);
  return db.select().from(dashboardEvents).where(eq(dashboardEvents.eventId, input.eventId)).limit(1).then(rows => rows[0]);
}

export async function listDashboardEvents(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(dashboardEvents).orderBy(desc(dashboardEvents.createdAt)).limit(limit);
}

export async function createMembershipPayment(input: typeof membershipPayments.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  await db.insert(membershipPayments).values(input);
  await db.insert(consumerSubscriptions).values({ userId: input.clientUserId, method: input.method, status: "PENDING" }).onDuplicateKeyUpdate({ set: { method: input.method, status: "PENDING", updatedAt: new Date() } });
  return db.select().from(membershipPayments).where(eq(membershipPayments.eventId, input.eventId)).limit(1).then(rows => rows[0]);
}
export async function confirmMembershipPayment(input: { eventId: string; clientUserId: string; periodEnd: Date }) {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const payments = await db.select().from(membershipPayments).where(and(eq(membershipPayments.eventId, input.eventId), eq(membershipPayments.clientUserId, input.clientUserId))).limit(1);
  if (!payments[0]) throw new Error("결제 신청을 찾을 수 없습니다.");
  await db.update(membershipPayments).set({ status: "CONFIRMED" }).where(eq(membershipPayments.eventId, input.eventId));
  await db.update(consumerSubscriptions).set({ status: "ACTIVE", currentPeriodEnd: input.periodEnd, updatedAt: new Date() }).where(eq(consumerSubscriptions.userId, input.clientUserId));
  return db.select().from(consumerSubscriptions).where(eq(consumerSubscriptions.userId, input.clientUserId)).limit(1).then(rows => rows[0]);
}
export async function getConsumerSubscription(userId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const configuredEnvironment = process.env.PAYMENT_ENVIRONMENT?.trim();
  const environment = configuredEnvironment === "test" || configuredEnvironment === "live"
    ? configuredEnvironment
    : process.env.NODE_ENV === "development" ? "test" : null;
  if (!environment) return undefined;
  return db.select({ status: membershipSubscriptions.status, currentPeriodEnd: membershipSubscriptions.periodEnd })
    .from(membershipSubscriptions)
    .where(and(eq(membershipSubscriptions.userOpenId, userId), eq(membershipSubscriptions.paymentEnvironment, environment)))
    .orderBy(desc(membershipSubscriptions.updatedAt))
    .limit(1)
    .then(rows => rows[0]);
}

export async function createPartnerApplication(input: typeof partnerApplications.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  await db.insert(partnerApplications).values(input);
  return db.select().from(partnerApplications).where(eq(partnerApplications.eventId, input.eventId)).limit(1).then(rows => rows[0]);
}

export async function listPartnerSettlements(clientUserId: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(partnerSettlements).where(eq(partnerSettlements.clientUserId, clientUserId)).orderBy(desc(partnerSettlements.month));
}

export async function ensureCommunicationRoom(input: { meetingId: number; meetingTitle: string; thumbnailUrl?: string; category?: string; roomType?: "meet" | "review"; clientUserId: string; displayName: string }) {
  const db = await getDb(); if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { communicationRooms, communicationMembers } = await import("../drizzle/schema");
  const roomType = input.roomType ?? "meet";
  const existingRoom = () => db.select().from(communicationRooms).where(and(eq(communicationRooms.meetingId, input.meetingId), eq(communicationRooms.roomType, roomType))).limit(1);
  const existing = await existingRoom();
  let room = existing[0];
  if (!room) {
    try {
      await db.insert(communicationRooms).values({ meetingId: input.meetingId, meetingTitle: input.meetingTitle, roomType, thumbnailUrl: input.thumbnailUrl, category: input.category });
    } catch (error) {
      if ((error as { code?: string }).code !== "ER_DUP_ENTRY") throw error;
    }
    room = (await existingRoom())[0];
  }
  if (!room) throw new Error("모임 대화방을 만들지 못했습니다.");
  const existingMember = await db.select().from(communicationMembers).where(and(eq(communicationMembers.roomId, room.id), eq(communicationMembers.clientUserId, input.clientUserId))).limit(1);
  if (existingMember[0]) {
    const joinedAt = new Date();
    await db.update(communicationMembers).set({
      displayName: input.displayName,
      leftAt: null,
      joinedAt,
    }).where(eq(communicationMembers.id, existingMember[0].id));
  }
  else {
    try {
      await db.insert(communicationMembers).values({ roomId: room.id, clientUserId: input.clientUserId, displayName: input.displayName });
    } catch (error) {
      if ((error as { code?: string }).code !== "ER_DUP_ENTRY") throw error;
      await db.update(communicationMembers).set({ displayName: input.displayName, leftAt: null, joinedAt: new Date() })
        .where(and(eq(communicationMembers.roomId, room.id), eq(communicationMembers.clientUserId, input.clientUserId)));
    }
  }
  return room;
}
export async function listCommunicationRooms(clientUserId: string) {
  const db = await getDb(); if (!db) return [];
  const { communicationRooms, communicationMembers, communicationMessages } = await import("../drizzle/schema");
  const rooms = await db.select({ room: communicationRooms, lastReadMessageId: communicationMembers.lastReadMessageId })
    .from(communicationRooms).innerJoin(communicationMembers, eq(communicationMembers.roomId, communicationRooms.id))
    .where(and(eq(communicationMembers.clientUserId, clientUserId), isNull(communicationMembers.leftAt)))
    .orderBy(desc(communicationRooms.lastMessageAt));
  if (!rooms.length) return [];
  const unreadRows = await db.select({ roomId: communicationMessages.roomId, unreadCount: count() })
    .from(communicationMessages).innerJoin(communicationMembers, eq(communicationMembers.roomId, communicationMessages.roomId))
    .where(and(
      inArray(communicationMessages.roomId, rooms.map(({ room }) => room.id)),
      eq(communicationMembers.clientUserId, clientUserId),
      isNull(communicationMembers.leftAt),
      ne(communicationMessages.senderId, clientUserId),
      gt(communicationMessages.id, sql`COALESCE(${communicationMembers.lastReadMessageId}, 0)`),
    )).groupBy(communicationMessages.roomId);
  const unreadByRoom = new Map(unreadRows.map(row => [row.roomId, Number(row.unreadCount)]));
  return rooms.map(({ room }) => ({ room, unreadCount: unreadByRoom.get(room.id) ?? 0 }));
}
export async function isActiveCommunicationMember(roomId: number, clientUserId: string) {
  const db = await getDb();
  if (!db) return process.env.NODE_ENV !== "production" || process.env.API_DEV_FALLBACK === "true";
  const { communicationMembers } = await import("../drizzle/schema");
  const rows = await db.select({ id: communicationMembers.id }).from(communicationMembers).where(and(eq(communicationMembers.roomId, roomId), eq(communicationMembers.clientUserId, clientUserId), isNull(communicationMembers.leftAt))).limit(1);
  return Boolean(rows[0]);
}
export async function listCommunicationMessages(roomId: number, limit = 100, beforeId?: number) {
  const db = await getDb(); if (!db) return [];
  const { communicationMessages } = await import("../drizzle/schema");
  const conditions = [eq(communicationMessages.roomId, roomId)];
  if (beforeId !== undefined) conditions.push(lt(communicationMessages.id, beforeId));
  return db.select().from(communicationMessages).where(and(...conditions)).orderBy(desc(communicationMessages.createdAt), desc(communicationMessages.id)).limit(limit);
}
async function notifyCommunicationRecipients(input: { roomId: number; clientMessageId: string; senderId: string }) {
  const db = await getDb();
  if (!db) return;
  const { communicationRooms, communicationMembers } = await import("../drizzle/schema");
  const [room] = await db.select({ roomType: communicationRooms.roomType }).from(communicationRooms)
    .where(eq(communicationRooms.id, input.roomId)).limit(1);
  const recipients = await db.select({ userOpenId: communicationMembers.clientUserId }).from(communicationMembers)
    .where(and(eq(communicationMembers.roomId, input.roomId), isNull(communicationMembers.leftAt), ne(communicationMembers.clientUserId, input.senderId)));
  const { createHash } = await import("node:crypto");
  await Promise.all(recipients.filter(recipient => recipient.userOpenId.length <= 64).map(async recipient => {
    const digest = createHash("sha256").update(`${input.clientMessageId}:${recipient.userOpenId}`).digest("hex");
    try {
      await createConsumerAppNotification({
        userOpenId: recipient.userOpenId,
        type: room?.roomType === "review" ? "trial_chat_message" : "community_chat_message",
        title: room?.roomType === "review" ? "체험단 채팅 새 메시지" : "모임 채팅 새 메시지",
        body: "확인하지 않은 새 메시지가 도착했습니다.",
        referenceId: String(input.roomId),
        idempotencyKey: `chat:${digest}`,
      });
    } catch {
      // Chat messages remain durable even if the optional notification write needs a retry.
    }
  }));
}
export async function createCommunicationMessage(input: { roomId: number; clientMessageId: string; senderId: string; senderName: string; text?: string; attachmentUrl?: string; attachmentType?: string }) {
  const db = await getDb(); if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { communicationMessages, communicationRooms } = await import("../drizzle/schema");
  const found = await db.select().from(communicationMessages).where(eq(communicationMessages.clientMessageId, input.clientMessageId)).limit(1);
  if (found[0]) { await notifyCommunicationRecipients(input); return found[0]; }
  await db.insert(communicationMessages).values(input);
  await db.update(communicationRooms).set({ lastMessage: input.text ?? "사진을 보냈어요.", lastMessageAt: new Date() }).where(eq(communicationRooms.id, input.roomId));
  const [saved] = await db.select().from(communicationMessages).where(eq(communicationMessages.clientMessageId, input.clientMessageId)).limit(1);
  await notifyCommunicationRecipients(input);
  return saved;
}
export async function leaveCommunicationRoom(roomId: number, clientUserId: string) {
  const db = await getDb(); if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { communicationMembers } = await import("../drizzle/schema");
  await db.update(communicationMembers).set({ leftAt: new Date() }).where(and(eq(communicationMembers.roomId, roomId), eq(communicationMembers.clientUserId, clientUserId)));
  return { success: true };
}

export async function markCommunicationRead(roomId: number, clientUserId: string, messageId: number) {
  const db = await getDb(); if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { communicationMembers, communicationMessages } = await import("../drizzle/schema");
  const [message] = await db.select({ id: communicationMessages.id }).from(communicationMessages)
    .where(and(eq(communicationMessages.roomId, roomId), eq(communicationMessages.id, messageId))).limit(1);
  if (!message) throw new Error("읽음 처리할 메시지를 찾을 수 없습니다.");
  await db.update(communicationMembers).set({ lastReadMessageId: sql`GREATEST(COALESCE(${communicationMembers.lastReadMessageId}, 0), ${message.id})` })
    .where(and(eq(communicationMembers.roomId, roomId), eq(communicationMembers.clientUserId, clientUserId), isNull(communicationMembers.leftAt)));
  return { success: true };
}

export async function createConsumerAppNotification(input: {
  userOpenId: string;
  audience?: "consumer" | "merchant" | "admin";
  type: string;
  mandatory?: boolean;
  title: string;
  body: string;
  referenceId?: string | null;
  idempotencyKey: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { consumerAppNotifications } = await import("../drizzle/schema");
  const publicId = (await import("node:crypto")).randomUUID();
  const audience = input.audience ?? "consumer";
  try {
    await db.insert(consumerAppNotifications).values({
      publicId,
      userOpenId: input.userOpenId,
      audience,
      type: input.type,
      mandatory: input.mandatory ?? false,
      title: input.title.slice(0, 200),
      body: input.body,
      referenceId: input.referenceId ?? null,
      idempotencyKey: input.idempotencyKey.slice(0, 128),
    });
  } catch (error) {
    if ((error as { code?: string }).code !== "ER_DUP_ENTRY") throw error;
  }
  const [saved] = await db.select().from(consumerAppNotifications)
    .where(and(eq(consumerAppNotifications.audience, audience), eq(consumerAppNotifications.userOpenId, input.userOpenId), eq(consumerAppNotifications.idempotencyKey, input.idempotencyKey.slice(0, 128))))
    .limit(1);
  if (!saved) throw new Error("알림 저장 결과를 확인할 수 없습니다.");
  return saved;
}

export async function listConsumerAppNotifications(userOpenId: string, audience: "consumer" | "merchant" | "admin" = "consumer") {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { consumerAppNotifications } = await import("../drizzle/schema");
  return db.select().from(consumerAppNotifications)
    .where(and(eq(consumerAppNotifications.audience, audience), eq(consumerAppNotifications.userOpenId, userOpenId)))
    .orderBy(desc(consumerAppNotifications.createdAt))
    .limit(200);
}

export async function markConsumerAppNotificationRead(userOpenId: string, publicId: string, audience: "consumer" | "merchant" | "admin" = "consumer") {
  const db = await getDb();
  if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다.");
  const { consumerAppNotifications } = await import("../drizzle/schema");
  await db.update(consumerAppNotifications).set({ readAt: new Date() })
    .where(and(
      eq(consumerAppNotifications.publicId, publicId),
      eq(consumerAppNotifications.audience, audience),
      eq(consumerAppNotifications.userOpenId, userOpenId),
      isNull(consumerAppNotifications.readAt),
    ));
  const [saved] = await db.select().from(consumerAppNotifications)
    .where(and(eq(consumerAppNotifications.publicId, publicId), eq(consumerAppNotifications.audience, audience), eq(consumerAppNotifications.userOpenId, userOpenId)))
    .limit(1);
  return saved ?? null;
}
