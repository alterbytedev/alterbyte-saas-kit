import { describe, it, expect, vi, beforeEach } from "vitest";
import { 
  generateSessionToken, 
  validateSessionToken, 
  createSession, 
  invalidateSession, 
  invalidateUserSessions 
} from "@/lib/server/auth";
import { prisma } from "@/lib/server/prisma";

// Mock prisma
vi.mock("@/lib/server/prisma", () => ({
  prisma: {
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe("Auth Module (Unit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generateSessionToken", () => {
    it("should generate a random string token", () => {
      const token = generateSessionToken();
      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
      expect(token.length).toBeGreaterThan(0);
    });

    it("should generate unique tokens", () => {
      const t1 = generateSessionToken();
      const t2 = generateSessionToken();
      expect(t1).not.toBe(t2);
    });
  });

  describe("createSession", () => {
    it("should create a session in the database", async () => {
      const token = "mock-token";
      const userId = "user-123";
      
      vi.mocked(prisma.session.create).mockImplementation(({ data }) => data as unknown as ReturnType<typeof prisma.session.create>);

      const session = await createSession(token, userId);
      
      expect(prisma.session.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: userId,
            expiresAt: expect.any(Date),
          }),
        })
      );
      expect(session.userId).toBe(userId);
      expect(session.id).toBeDefined(); // sessionId is derived from hashed token
    });
  });

  describe("validateSessionToken", () => {
    it("should return nulls if the session does not exist", async () => {
      vi.mocked(prisma.session.findUnique).mockResolvedValue(null);
      
      const result = await validateSessionToken("non-existent-token");
      
      expect(result.session).toBeNull();
      expect(result.user).toBeNull();
    });

    it("should return null if the session is expired", async () => {
      const expiredDate = new Date(Date.now() - 1000); // 1s ago
      const mockResult = {
        id: "mock-session-id",
        userId: "user-id",
        expiresAt: expiredDate,
        user: { 
          id: "user-id", 
          email: "test@example.com",
          role: "user",
          passwordHash: "hash",
          emailVerified: false
        }
      };
      
      vi.mocked(prisma.session.findUnique).mockResolvedValue(mockResult as unknown as Awaited<ReturnType<typeof prisma.session.findUnique>>);
      
      const result = await validateSessionToken("expired-token");
      
      expect(result.session).toBeNull();
      // The code uses the calculated sessionId (hash of "expired-token") for the delete call
      expect(prisma.session.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: expect.any(String) }
        })
      );
    });

    it("should return session and user for a valid token", async () => {
      const futureDate = new Date(Date.now() + 1000 * 60 * 60); // 1h future
      const mockResult = {
        id: "mock-session-id",
        userId: "user-id",
        expiresAt: futureDate,
        user: { 
          id: "user-id", 
          email: "test@example.com",
          role: "user",
          passwordHash: "hash",
          emailVerified: true
        }
      };
      
      vi.mocked(prisma.session.findUnique).mockResolvedValue(mockResult as unknown as Awaited<ReturnType<typeof prisma.session.findUnique>>);
      
      const result = await validateSessionToken("valid-token");
      
      expect(result.session).not.toBeNull();
      expect(result.user).toEqual(mockResult.user);
    });
    
    it("should refresh session expiry if less than half original age remains", async () => {
        // SESSION_MAX_AGE is 2 weeks. If we are within 1 week of expiration, it should update.
        // Current age remaining: 6 days
        const expiryDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 6); // 6 days from now
        const mockResult = {
          id: "mock-session-id",
          userId: "user-id",
          expiresAt: expiryDate,
          user: { 
            id: "user-id", 
            email: "test@example.com",
            role: "user",
            passwordHash: "hash",
            emailVerified: true
          }
        };
        
        vi.mocked(prisma.session.findUnique).mockResolvedValue(mockResult as unknown as Awaited<ReturnType<typeof prisma.session.findUnique>>);
        
        await validateSessionToken("refresh-needed-token");
        
        expect(prisma.session.update).toHaveBeenCalledWith(
          expect.objectContaining({
            where: { id: expect.any(String) },
            data: expect.objectContaining({
              expiresAt: expect.any(Date)
            })
          })
        );
    });
  });

  describe("invalidateSession", () => {
    it("should delete the session from the database", async () => {
      await invalidateSession("session-id");
      expect(prisma.session.delete).toHaveBeenCalledWith({ where: { id: "session-id" } });
    });
  });

  describe("invalidateUserSessions", () => {
    it("should delete all user sessions from the database", async () => {
      await invalidateUserSessions("user-123");
      expect(prisma.session.deleteMany).toHaveBeenCalledWith({ where: { userId: "user-123" } });
    });
  });
});
