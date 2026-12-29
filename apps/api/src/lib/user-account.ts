import type { Role } from "@petrikhu/contracts";
import type { auth } from "../auth";

export type CredentialUserContext = Awaited<typeof auth.$context>;

export async function createCredentialUser(
  input: {
    name: string;
    email: string;
    password: string;
    role: Role;
  },
  ctx: CredentialUserContext,
) {
  const email = input.email.toLowerCase();
  const passwordHash = await ctx.password.hash(input.password);
  const created = await ctx.internalAdapter.createUser(
    {
      email,
      name: input.name,
      emailVerified: true,
      role: input.role,
    },
    { method: "email-password" },
  );

  if (!created) {
    throw new Error("Failed to create user");
  }

  try {
    await ctx.internalAdapter.linkAccount({
      userId: created.id,
      providerId: "credential",
      accountId: created.id,
      password: passwordHash,
    });
  } catch (error) {
    await ctx.internalAdapter.deleteUser(created.id).catch(() => {});
    throw error;
  }

  return created;
}
