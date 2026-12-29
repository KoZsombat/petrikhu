import { describe, expect, test } from "bun:test";
import {
  createCredentialUser,
  type CredentialUserContext,
} from "../src/lib/user-account";

type Context = CredentialUserContext;

const makeContext = (overrides: { linkFails?: boolean } = {}) => {
  const calls: Record<string, unknown[]> = {
    hash: [],
    createUser: [],
    linkAccount: [],
    deleteUser: [],
  };

  const context = {
    password: {
      hash: async (password: string) => {
        calls.hash.push(password);
        return `hashed:${password}`;
      },
    },
    internalAdapter: {
      createUser: async (data: unknown, source: unknown) => {
        calls.createUser.push([data, source]);
        return {
          id: "user-1",
          email: "person@example.com",
          name: "Person",
          role: "author",
        };
      },
      linkAccount: async (account: unknown) => {
        calls.linkAccount.push(account);
        if (overrides.linkFails) throw new Error("link failed");
        return account;
      },
      deleteUser: async (id: string) => {
        calls.deleteUser.push(id);
      },
    },
  } as unknown as Context;

  return { context, calls };
};

describe("credential user creation", () => {
  test("creates a user with a hashed credential account without the sign-up endpoint", async () => {
    const { context, calls } = makeContext();

    const created = await createCredentialUser(
      {
        name: "Person",
        email: "Person@Example.com",
        password: "secret-password",
        role: "author",
      },
      context,
    );

    expect(created.id).toBe("user-1");
    expect(calls.hash).toEqual(["secret-password"]);
    expect(calls.createUser).toEqual([
      [
        {
          email: "person@example.com",
          name: "Person",
          emailVerified: true,
          role: "author",
        },
        { method: "email-password" },
      ],
    ]);
    expect(calls.linkAccount).toEqual([
      {
        userId: "user-1",
        providerId: "credential",
        accountId: "user-1",
        password: "hashed:secret-password",
      },
    ]);
    expect(calls.deleteUser).toEqual([]);
  });

  test("deletes the created user when credential linking fails", async () => {
    const { context, calls } = makeContext({ linkFails: true });

    await expect(
      createCredentialUser(
        {
          name: "Person",
          email: "person@example.com",
          password: "secret-password",
          role: "reviewer",
        },
        context,
      ),
    ).rejects.toThrow("link failed");
    expect(calls.deleteUser).toEqual(["user-1"]);
  });
});
