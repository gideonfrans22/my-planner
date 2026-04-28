import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";

export const authConfig: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "Planner Login",
      credentials: {
        name: { label: "Name", type: "text" },
        email: { label: "Email", type: "email" },
      },
      authorize(credentials) {
        const name = String(credentials?.name ?? "").trim();
        const email = String(credentials?.email ?? "").trim().toLowerCase();

        if (!name || !email) {
          return null;
        }

        return {
          id: crypto.randomUUID(),
          name,
          email,
          role: "authenticated" as const,
        };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = String(user.id);
        token.name = user.name;
        token.email = user.email;
        token.role = "authenticated";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = String(token.role ?? "authenticated");
      }
      return session;
    },
  },
};

export function auth() {
  return getServerSession(authConfig);
}
