import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/server/auth";
import { getServerMockDb } from "@/lib/server/mockDb";
import type { CommunityPost, CourseCategory } from "@/types/yunji";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category");
  const db = getServerMockDb();

  const data =
    !category || category === "ALL"
      ? db.posts
      : db.posts.filter((p) => p.category === category);

  return NextResponse.json({
    ok: true,
    total: data.length,
    data,
  });
}

interface CreatePostPayload {
  postType?: CommunityPost["postType"];
  category?: CourseCategory;
  content: string;
  locationTag?: string;
  workoutSummary?: string;
  imageUrl?: string;
  mealSnapshot?: CommunityPost["mealSnapshot"];
  tags?: string[];
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);

  let body: CreatePostPayload;
  try {
    body = (await req.json()) as CreatePostPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON_BODY" },
      { status: 400 }
    );
  }

  if (!body.content?.trim()) {
    return NextResponse.json(
      { ok: false, error: "CONTENT_REQUIRED" },
      { status: 400 }
    );
  }

  const db = getServerMockDb();
  const rewardTokens = 20;
  db.user.tokenBalance += rewardTokens;

  const newPost: CommunityPost = {
    id: `post_api_${Date.now()}`,
    postType: body.postType || "WORKOUT_LOG",
    category: body.category || "健身 Fitness",
    authorId: auth.userId,
    authorName: db.user.name,
    authorBadge: `Lv.${db.user.level} ${db.user.primaryGoal}中`,
    avatarInitials: db.user.avatarInitials,
    avatarGradient: "from-[#c8ff00] to-[#22d3ee]",
    timeAgo: "剛剛",
    locationTag: body.locationTag || db.user.preferredGym,
    content: body.content.trim(),
    workoutSummary: body.workoutSummary || "雲集每日健康打卡",
    imageUrl: body.imageUrl,
    mealSnapshot: body.mealSnapshot,
    tags: body.tags || ["雲集打卡"],
    likes: 1,
    comments: 0,
    commentsList: [],
  };

  db.posts.unshift(newPost);

  return NextResponse.json(
    {
      ok: true,
      post: newPost,
      rewardTokens,
      balanceAfter: db.user.tokenBalance,
    },
    { status: 201 }
  );
}
