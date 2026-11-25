import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from "@nestjs/common";
import type { FastifyReply, FastifyRequest } from "fastify";
import {
  createIssueInput,
  editIssueInput,
  issueQuery,
  loginInput,
  passwordInput,
  projectInput,
  projectMemberInput,
  transitionInput,
  userInput,
  uuid,
  workspaceInput,
  workspaceMemberInput,
} from "@charweave/contracts";
import { checkSchema } from "@charweave/db";
import { Accounts, requireAdmin, requireOrigin } from "./accounts.js";
import { ApiError, parse, respond } from "./http.js";
import { Store } from "./store.js";
import { Work } from "./work.js";

function version(request: FastifyRequest) {
  const header = request.headers["if-match"];
  const match =
    typeof header === "string" ? /^"([1-9][0-9]{0,9})"$/.exec(header) : null;
  if (!match || Number(match[1]) > 2147483647) {
    throw new ApiError(
      "VERSION_REQUIRED",
      "Send the current issue version in If-Match.",
      428,
    );
  }
  return Number(match[1]);
}

@Controller("health")
export class HealthController {
  constructor(private readonly store: Store) {}

  @Get("live")
  live(@Req() request: FastifyRequest) {
    return respond(request, { status: "ok" });
  }

  @Get("ready")
  async ready(@Req() request: FastifyRequest) {
    try {
      await checkSchema(this.store.db);
    } catch {
      throw new ApiError(
        "UNAVAILABLE",
        "The database is unavailable or its schema is incompatible.",
        503,
      );
    }
    return respond(request, { status: "ready" });
  }
}

@Controller("auth")
export class AuthController {
  constructor(private readonly accounts: Accounts) {}

  @Get("setup")
  async setup(@Req() request: FastifyRequest) {
    return respond(request, await this.accounts.setupStatus());
  }

  @Post("login")
  @HttpCode(200)
  async login(
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    requireOrigin(request);
    const input = parse(loginInput, body);
    return respond(
      request,
      await this.accounts.login(input.username, input.password, reply),
    );
  }

  @Get("me")
  async me(@Req() request: FastifyRequest) {
    return respond(
      request,
      await this.accounts.session(request, { limited: true }),
    );
  }

  @Post("logout")
  @HttpCode(200)
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    await this.accounts.logout(request, reply);
    return respond(request, null);
  }

  @Post("password/change")
  @HttpCode(200)
  async changePassword(
    @Body() body: unknown,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const input = parse(passwordInput, body);
    return respond(
      request,
      await this.accounts.changePassword(
        request,
        reply,
        input.currentPassword,
        input.newPassword,
      ),
    );
  }
}

@Controller("admin")
export class AdminController {
  constructor(private readonly accounts: Accounts) {}

  @Get("users")
  async users(@Req() request: FastifyRequest) {
    const { user } = await this.accounts.session(request);
    requireAdmin(user);
    return respond(request, await this.accounts.listUsers());
  }

  @Post("users")
  async createUser(@Req() request: FastifyRequest, @Body() body: unknown) {
    const { user } = await this.accounts.session(request, { write: true });
    requireAdmin(user);
    return respond(
      request,
      await this.accounts.create(parse(userInput, body), user.id, request.id),
    );
  }

  @Get("audit")
  async audit(@Req() request: FastifyRequest) {
    const { user } = await this.accounts.session(request);
    requireAdmin(user);
    return respond(request, await this.accounts.listAudit());
  }
}

@Controller()
export class WorkController {
  constructor(
    private readonly accounts: Accounts,
    private readonly work: Work,
  ) {}

  private async actor(request: FastifyRequest) {
    const { user } = await this.accounts.session(request, { write: true });
    return { user, requestId: request.id };
  }

  @Get("workspaces")
  async workspaces(@Req() request: FastifyRequest) {
    const { user } = await this.accounts.session(request);
    return respond(request, await this.work.listWorkspaces(user));
  }

  @Post("workspaces")
  async createWorkspace(@Req() request: FastifyRequest, @Body() body: unknown) {
    const actor = await this.actor(request);
    const { name, slug } = parse(workspaceInput, body);
    return respond(request, await this.work.createWorkspace(actor, name, slug));
  }

  @Get("workspaces/:id/members")
  async workspaceMembers(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
  ) {
    const { user } = await this.accounts.session(request);
    return respond(
      request,
      await this.work.workspaceMembers(parse(uuid, id), user),
    );
  }

  @Post("workspaces/:id/members")
  async addWorkspaceMember(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const actor = await this.actor(request);
    return respond(
      request,
      await this.work.addWorkspaceMember(
        parse(uuid, id),
        actor,
        parse(workspaceMemberInput, body).username,
      ),
    );
  }

  @Delete("workspaces/:id/members/:memberId")
  async removeWorkspaceMember(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Param("memberId") memberId: string,
  ) {
    const actor = await this.actor(request);
    return respond(
      request,
      await this.work.removeWorkspaceMember(
        parse(uuid, id),
        parse(uuid, memberId),
        actor,
      ),
    );
  }

  @Get("workspaces/:id/projects")
  async projects(@Req() request: FastifyRequest, @Param("id") id: string) {
    const { user } = await this.accounts.session(request);
    return respond(
      request,
      await this.work.listProjects(parse(uuid, id), user),
    );
  }

  @Post("workspaces/:id/projects")
  async createProject(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const actor = await this.actor(request);
    const { name, key, description } = parse(projectInput, body);
    return respond(
      request,
      await this.work.createProject(
        parse(uuid, id),
        actor,
        name,
        key,
        description,
      ),
    );
  }

  @Get("projects/:id")
  async project(@Req() request: FastifyRequest, @Param("id") id: string) {
    const { user } = await this.accounts.session(request);
    return respond(request, await this.work.project(parse(uuid, id), user));
  }

  @Get("projects/:id/members")
  async projectMembers(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
  ) {
    const { user } = await this.accounts.session(request);
    return respond(
      request,
      await this.work.projectMembers(parse(uuid, id), user),
    );
  }

  @Post("projects/:id/members")
  async setProjectMember(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const actor = await this.actor(request);
    const { username, role } = parse(projectMemberInput, body);
    return respond(
      request,
      await this.work.setProjectMember(parse(uuid, id), actor, username, role),
    );
  }

  @Delete("projects/:id/members/:memberId")
  async removeProjectMember(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Param("memberId") memberId: string,
  ) {
    const actor = await this.actor(request);
    return respond(
      request,
      await this.work.removeProjectMember(
        parse(uuid, id),
        parse(uuid, memberId),
        actor,
      ),
    );
  }

  @Get("projects/:id/issues")
  async issues(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Query() query: unknown,
  ) {
    const { user } = await this.accounts.session(request);
    return respond(
      request,
      await this.work.listIssues(
        parse(uuid, id),
        user,
        parse(issueQuery, query),
      ),
    );
  }

  @Post("projects/:id/issues")
  async createIssue(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const actor = await this.actor(request);
    const key = request.headers["idempotency-key"];
    if (typeof key !== "string" || !/^[\w.-]{1,100}$/.test(key)) {
      throw new ApiError(
        "INVALID_REQUEST_KEY",
        "Send an Idempotency-Key for this issue.",
        400,
      );
    }
    return respond(
      request,
      await this.work.createIssue(
        parse(uuid, id),
        actor,
        parse(createIssueInput, body),
        key,
      ),
    );
  }

  @Get("issues/:id")
  async issue(@Req() request: FastifyRequest, @Param("id") id: string) {
    const { user } = await this.accounts.session(request);
    return respond(request, await this.work.issue(parse(uuid, id), user));
  }

  @Patch("issues/:id")
  async updateIssue(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const actor = await this.actor(request);
    return respond(
      request,
      await this.work.updateIssue(
        parse(uuid, id),
        actor,
        version(request),
        parse(editIssueInput, body),
      ),
    );
  }

  @Post("issues/:id/transition")
  @HttpCode(200)
  async transition(
    @Req() request: FastifyRequest,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const actor = await this.actor(request);
    return respond(
      request,
      await this.work.updateIssue(
        parse(uuid, id),
        actor,
        version(request),
        parse(transitionInput, body),
      ),
    );
  }
}
