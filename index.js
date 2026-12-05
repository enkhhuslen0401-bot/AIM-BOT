function getStepLogger(manager) {
    try {
        if (manager && typeof manager.getLogger === "function") {
            return manager.getLogger();
        }
    }
    catch (_error) {
        // Ignore and fall back to console logger.
    }
    return {
        info: function (message) { if (typeof console !== "undefined" && console.log) { console.log(message); } },
        warn: function (message) { if (typeof console !== "undefined" && console.warn) { console.warn(message); } },
        error: function (message) { if (typeof console !== "undefined" && console.error) { console.error(message); } },
        severe: function (message) { if (typeof console !== "undefined" && console.error) { console.error(message); } }
    };
}

/**
 * STEP Business Rule
 * Trademark: AI Labz Ltd (TM)
 * Purpose: Describe the rule intent and expected side effects.
 * Notes: Keep transactions short and avoid repeated writes in loops.
 */


require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    Events,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits,
    SlashCommandBuilder,
    MessageFlags
} = require("discord.js");

const fs = require("node:fs/promises");
const path = require("node:path");

// ==============================
// AIM WELCOME BOT CONFIGURATION
// ==============================

const E = process.env;

const keys = [
    "GUILD_ID",
    "WELCOME_CHANNEL_ID",
    "RULES_CHANNEL_ID",
    "INTRO_CHANNEL_ID",
    "TICKET_CHANNEL_ID",
    "LOG_CHANNEL_ID",
    "CONTROL_CHANNEL_ID",
    "MEMBER_ROLE_ID"
];

for (const key of keys) {
    if (!/^\d{17,20}$/.test(E[key] || "")) {
        throw new Error(`Invalid ${key}`);
    }
}

if (!E.DISCORD_TOKEN || E.DISCORD_TOKEN === "YOUR_BOT_TOKEN") {
    throw new Error("Set DISCORD_TOKEN in .env");
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages
    ],
    allowedMentions: {
        parse: [],
        repliedUser: false
    }
});

// ==============================
// DATA STORAGE
// ==============================

const file = path.join(
    process.cwd(),
    "data",
    "state.json"
);

let state = {
    intro: {},
    panels: {}
};

let queue = Promise.resolve();

/**
 * STEP business rule function: serial.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} fn
 */
function serial(fn) {
    const p = queue.then(fn);
    queue = p.catch(console.error);
    return p;
}

async function save() {
    await fs.mkdir(path.dirname(file), {
        recursive: true
    });

    await fs.writeFile(
        file + ".tmp",
        JSON.stringify(state, null, 2)
    );

    await fs.rename(file + ".tmp", file);
}

async function channel(id) {
    const c = await client.channels.fetch(id);

    if (
        !c?.isTextBased() ||
        c.guildId !== E.GUILD_ID ||
        !c.send
    ) {
        throw new Error(`Invalid channel ${id}`);
    }

    return c;
}

// ==============================
// EMBED DESIGN
// ==============================

/**
 * STEP business rule function: base.
 * TODO: Describe purpose, side effects, and expected node/context state.
 */
function base() {
    const embed = new EmbedBuilder()
        .setColor(0x25282d)
        .setFooter({
            text: "AIM CLAN | OFFICIAL SYSTEM"
        });

    if (E.LOGO_URL) {
        embed.setAuthor({
            name: "AIM CLAN",
            iconURL: E.LOGO_URL
        });
    }

    return embed;
}

/**
 * STEP business rule function: link.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} id
 * @param {*} label
 * @param {*} emoji
 */
function link(id, label, emoji) {
    return new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setURL(
            `https://discord.com/channels/${E.GUILD_ID}/${id}`
        )
        .setLabel(label)
        .setEmoji(emoji);
}

/**
 * STEP business rule function: btn.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} id
 * @param {*} label
 * @param {*} style
 */
function btn(
    id,
    label,
    style = ButtonStyle.Secondary
) {
    return new ButtonBuilder()
        .setCustomId(id)
        .setLabel(label)
        .setStyle(style);
}

/**
 * STEP business rule function: row.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} components
 */
function row(...components) {
    return new ActionRowBuilder()
        .addComponents(...components);
}

// ==============================
// 50 RANDOM WELCOME MESSAGES
// ==============================

const greetings = [
    "Эндээс чиний шинэ түүх эхэлнэ.",
    "Хэн ирчихэв ээ? Тухлаарай.",
    "Эцэст нь зөв газраа олжээ.",
    "Дахиад нэг ирээдүйн домог нэмэгдлээ.",
    "Энэ нэрийг тогтоогоод аваарай.",
    "Шинэ танил, шинэ боломж.",
    "Одоо л сонирхолтой болох нь дээ.",
    "Манай хэдтэй танилцаад тухлаарай.",
    "Ирээдүйн MVP орж ирлээ ч юм билүү?",
    "AIM-ийн ертөнцөд тавтай морил.",
    "Лобби нэг хүнээр нэмэгдлээ.",
    "Шинэ тоглогч илэрлээ.",
    "Өнөөдрийн хамгийн шинэ танил.",
    "Шинэ орчиндоо тухлаарай.",
    "Чамайг хүлээж байлаа гэж бодъё.",
    "Манай чатад шинэ нэр нэмэгдлээ.",
    "GG, зөв серверээ олжээ.",
    "Танилцаад, хөгжилдөөрэй.",
    "Шинэ адал явдал эхэллээ.",
    "Бүгдээрээ шинэ хүнээ угтаарай.",
    "Энд rank-аас илүү хүндлэл чухал.",
    "Шинэ teammate байж ч мэднэ.",
    "Сайн уу, шинэ тоглогч!",
    "Манай хаалга чамд нээлттэй.",
    "AIM-д нэг шинэ нүүр нэмэгдлээ.",
    "Өөрийнхөөрөө байгаарай.",
    "Серверийн уур амьсгал нэг шат ахилаа.",
    "Шинэ нэр, шинэ түүх.",
    "Тоглолт ч, нөхөрлөл ч эндээс.",
    "Чатад мэнд мэдээд яваарай.",
    "Шинэ хүн ирэх сайхан шүү.",
    "Тавтай морил, тухтай байгаарай.",
    "Дараагийн GG-г хамтдаа.",
    "Манай лоббид зай бий.",
    "Шинэ тоглогчийн дебют!",
    "AIM-ийн чатад тавтай морил.",
    "Сайн тоглолт, сайхан нөхөрлөл хүсье.",
    "Шинэ хүнээ танилцуулъя.",
    "Өнөөдөр нэг шинэ танилтай боллоо.",
    "Манайхаар саатаарай.",
    "Танилуудын хүрээ тэллээ.",
    "Энд хүн бүр анх шинэ байсан.",
    "Сайн уу, AIM-д тавтай морил.",
    "Шинэ chapter эхэллээ.",
    "Чиний анхны мэндчилгээг хүлээж байна.",
    "Лобби бэлэн, тухлаарай.",
    "Шинэ боломжийн хаалга нээгдлээ.",
    "Хамтдаа хөгжилтэй байцгаая.",
    "AIM-ийн шинэ зочин ирлээ.",
    "Энэ бол чиний шинэ эхлэл."
];

const thanks = [
    "Танилцсандаа таатай байна!",
    "Шинэ хүнтэйгээ танилцаарай.",
    "Танилцуулгаа үлдээсэнд баярлалаа.",
    "Манайхаар тухлаарай!",
    "Шинэ танил, магадгүй ирээдүйн teammate."
];

/**
 * STEP business rule function: pick.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} array
 */
function pick(array) {
    return array[
        Math.floor(Math.random() * array.length)
    ];
}

// ==============================
// DISCORD RULES SYSTEM
// ==============================

/**
 * STEP business rule function: rules.
 * TODO: Describe purpose, side effects, and expected node/context state.
 */
function rules() {
    return {
        embeds: [
            base()
                .setTitle("📜 ┃ AIM・DISCORD RULES")
                .setDescription(
                    "**01.** Бусдыг хүндэтгэж, соёлтой харилцах.\n\n" +
                    "**02.** Хэрүүл маргаан, доромжлол, дарамт гаргахгүй байх.\n\n" +
                    "**03.** Spam болон зөвшөөрөлгүй сурталчилгаа хийхгүй байх.\n\n" +
                    "**04.** Зохисгүй контент, сэжигтэй холбоос тараахгүй байх.\n\n" +
                    "**05.** Суваг бүрийг зориулалтын дагуу ашиглах.\n\n" +
                    "**06.** Бусдын хувийн мэдээллийг зөвшөөрөлгүй тараахгүй байх.\n\n" +
                    "Бүгдээрээ тухтай, хөгжилтэй орчныг бүрдүүлцгээе.\n\n" +
                    "**— AIM MANAGEMENT**"
                )
        ],
        components: [
            row(
                btn(
                    "aim:accept",
                    "✓ Дүрэм зөвшөөрөх",
                    ButtonStyle.Success
                )
            )
        ]
    };
}

// ==============================
// INTRODUCTION PANEL
// ==============================

/**
 * STEP business rule function: introPanel.
 * TODO: Describe purpose, side effects, and expected node/context state.
 */
function introPanel() {
    return {
        embeds: [
            base()
                .setTitle("👤 ┃ AIM・INTRODUCTION")
                .setDescription(
                    "Шинэ орчин, шинэ хүмүүс, шинэ нөхөрлөл.\n" +
                    "AIM-ийнхантай танилцацгаая!\n\n" +
                    "**ТАНИЛЦУУЛГЫН ЗАГВАР**\n\n" +
                    "・ Нэр / Nickname\n" +
                    "・ CS2 тоглосон цаг / Rank\n" +
                    "・ Steam / FACEIT (заавал биш)\n" +
                    "・ Сонирхол, давуу болон сул тал\n" +
                    "・ AIM-д нэгдсэн шалтгаан\n\n" +
                    "Хувийн мэдээллээ нийтлэх шаардлагагүй.\n" +
                    "Танилцуулга нийтэд харагдана.\n\n" +
                    "**Өөрийнхөөрөө бай. Энд хүн бүр анх танихгүй хүн байсан.**"
                )
        ],
        components: [
            row(
                btn(
                    "aim:intro",
                    "Өөрийгөө танилцуулах",
                    ButtonStyle.Primary
                ),
                btn(
                    "aim:edit",
                    "Засах"
                ),
                btn(
                    "aim:delete",
                    "Устгах",
                    ButtonStyle.Danger
                )
            )
        ]
    };
}

// ==============================
// AUDIT LOG SYSTEM
// ==============================

async function log(title, description) {
    try {
        const logChannel = await channel(
            E.LOG_CHANNEL_ID
        );

        await logChannel.send({
            embeds: [
                base()
                    .setTitle(title)
                    .setDescription(description)
                    .setTimestamp()
            ]
        });

    } catch (error) {
        console.error("Log:", error.message);
    }
}

// ==============================
// WELCOME SYSTEM
// ==============================

async function welcome(member) {
    const embed = base()
        .setTitle(
            "🎯 ┃ AIM CLAN-Д ТАВТАЙ МОРИЛ!"
        )
        .setDescription(
            `${member} — ${pick(greetings)}\n\n` +
            "📜 Дүрэмтэй танилцаж, зөвшөөрөөрэй.\n\n" +
            "👤 Өөрийгөө танилцуулаарай.\n\n" +
            "🎫 Кланд элсэхийг хүсвэл ticket нээгээрэй."
        )
        .setThumbnail(
            member.displayAvatarURL()
        )
        .addFields({
            name: "👥 Серверийн гишүүд",
            value: `${member.guild.memberCount}`,
            inline: true
        })
        .setTimestamp();

    if (E.BANNER_URL) {
        embed.setImage(E.BANNER_URL);
    }

    const welcomeChannel = await channel(
        E.WELCOME_CHANNEL_ID
    );

    await welcomeChannel.send({
        content: `${member}`,
        allowedMentions: {
            users: [member.id]
        },
        embeds: [embed],
        components: [
            row(
                link(
                    E.RULES_CHANNEL_ID,
                    "Дүрэм",
                    "📜"
                ),
                link(
                    E.INTRO_CHANNEL_ID,
                    "Танилцах",
                    "👤"
                ),
                link(
                    E.TICKET_CHANNEL_ID,
                    "Элсэх хүсэлт",
                    "🎫"
                )
            )
        ]
    });
}

// ==============================
// PANEL MANAGEMENT
// ==============================

async function panel(
    key,
    id,
    payload,
    move = false
) {
    const c = await channel(id);
    const old = state.panels[key];

    let message;

    if (old && !move) {
        message = await c.messages
            .fetch(old)
            .catch(() => null);

        if (message) {
            await message.edit(payload);
            return;
        }
    }

    message = await c.send(payload);

    state.panels[key] = message.id;

    await save();

    if (old) {
        await c.messages
            .delete(old)
            .catch(() => {});
    }
}

// ==============================
// STICKY MESSAGE SYSTEM
// ==============================

let stickyTimer;

/**
 * STEP business rule function: sticky.
 * TODO: Describe purpose, side effects, and expected node/context state.
 */
function sticky() {
    if (!state.panels.intro) return;

    clearTimeout(stickyTimer);

    stickyTimer = setTimeout(() => {
        serial(() =>
            panel(
                "intro",
                E.INTRO_CHANNEL_ID,
                introPanel(),
                true
            )
        ).catch(console.error);
    }, 4000);
}

// ==============================
// INTRODUCTION MODAL
// ==============================

const fields = [
    ["nick", "Nickname", 100, true],
    ["rank", "CS2 цаг / Rank", 120, false],
    [
        "links",
        "Steam / FACEIT (заавал биш)",
        250,
        false
    ],
    [
        "interest",
        "Сонирхол, давуу / сул тал",
        500,
        false
    ],
    [
        "reason",
        "AIM-д нэгдсэн шалтгаан",
        500,
        false
    ]
];

/**
 * STEP business rule function: modal.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} edit
 * @param {*} user
 */
function modal(edit, user) {
    const m = new ModalBuilder()
        .setCustomId("aim:submit")
        .setTitle(
            edit
                ? "Танилцуулгаа засах"
                : "Өөрийгөө танилцуулах"
        );

    const previous =
        state.intro[user]?.values || {};

    for (const [
        id,
        label,
        max,
        required
    ] of fields) {
        const input = new TextInputBuilder()
            .setCustomId(id)
            .setLabel(label)
            .setStyle(
                max > 250
                    ? TextInputStyle.Paragraph
                    : TextInputStyle.Short
            )
            .setMaxLength(max)
            .setRequired(required);

        if (edit && previous[id]) {
            input.setValue(previous[id]);
        }

        m.addComponents(row(input));
    }

    return m;
}

/**
 * STEP business rule function: introEmbed.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} interaction
 * @param {*} values
 */
function introEmbed(interaction, values) {
    return base()
        .setTitle("👤 ┃ AIM・MEMBER INTRO")
        .setThumbnail(
            interaction.user.displayAvatarURL()
        )
        .setDescription(
            `<@${interaction.user.id}>`
        )
        .addFields(
            fields.map(([id, label]) => ({
                name: label,
                value: values[id] || "—"
            }))
        )
        .setTimestamp();
}

// ==============================
// SLASH COMMANDS
// ==============================

const commands = [
    [
        "setup-rules",
        "Нийт хэрэглэгчдийн дүрэм байрлуулах"
    ],
    [
        "setup-intro",
        "Танилцуулгын самбар байрлуулах"
    ],
    [
        "setup-all",
        "Бүх самбар тохируулах"
    ],
    [
        "test-welcome",
        "Мэндчилгээ турших"
    ],
    [
        "status",
        "Bot-ийн төлөв"
    ],
    [
        "stats",
        "Серверийн статистик"
    ],
    [
        "edit-intro",
        "Танилцуулгаа засах"
    ],
    [
        "help",
        "Командын жагсаалт"
    ]
].map(([name, description]) => {
    const command = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description);

    if (
        !["edit-intro", "help", "stats"]
            .includes(name)
    ) {
        command.setDefaultMemberPermissions(
            PermissionFlagsBits.ManageGuild
        );
    }

    return command.toJSON();
});

// ==============================
// BOT READY
// ==============================

client.once(
    Events.ClientReady,
    async (c) => {
        console.log("=======================");
        console.log(" AIM WELCOME BOT ONLINE");
        console.log("=======================");
        console.log(`Ready: ${c.user.tag}`);

        try {
            const guild = await c.guilds.fetch(
                E.GUILD_ID
            );

            await guild.commands.set(commands);

            console.log("Commands registered");

            for (const key of keys.filter(
                k => k.endsWith("CHANNEL_ID")
            )) {
                await channel(E[key]);
                console.log(`${key}: OK`);
            }

            const role = await guild.roles.fetch(
                E.MEMBER_ROLE_ID
            );

            console.log(
                "Member role:",
                role?.name,
                "editable:",
                role?.editable
            );

        } catch (error) {
            console.error("Setup check:", error);
        }
    }
);

// ==============================
// MEMBER JOIN EVENT
// ==============================

client.on(
    Events.GuildMemberAdd,
    async (member) => {
        if (
            member.guild.id !== E.GUILD_ID ||
            member.user.bot
        ) return;

        try {
            await welcome(member);
        } catch (error) {
            console.error(error);
        }

        await log(
            "📥 Шинэ хэрэглэгч",
            `${member.user.tag} (${member.id})`
        );
    }
);

// ==============================
// MEMBER LEAVE EVENT
// ==============================

client.on(
    Events.GuildMemberRemove,
    async (member) => {
        if (
            member.guild.id === E.GUILD_ID &&
            !member.user.bot
        ) {
            await log(
                "📤 Серверээс гарсан",
                `${member.user.tag} (${member.id})`
            );
        }
    }
);

// ==============================
// STICKY EVENT
// ==============================

client.on(
    Events.MessageCreate,
    (message) => {
        if (
            message.guildId === E.GUILD_ID &&
            message.channelId === E.INTRO_CHANNEL_ID &&
            !message.author.bot
        ) {
            sticky();
        }
    }
);

/**
 * STEP business rule function: privateReply.
 * TODO: Describe purpose, side effects, and expected node/context state.
 * @param {*} interaction
 * @param {*} content
 */
function privateReply(interaction, content) {
    return interaction.reply({
        content,
        flags: MessageFlags.Ephemeral
    });
}

// ==============================
// INTERACTION HANDLER
// ==============================

client.on(
    Events.InteractionCreate,
    async (i) => {
        if (i.guildId !== E.GUILD_ID) return;

        try {

            // RULES ACCEPT BUTTON

            if (i.isButton()) {

                if (i.customId === "aim:accept") {

                    await i.deferReply({
                        flags: MessageFlags.Ephemeral
                    });

                    const member =
                        await i.guild.members.fetch(
                            i.user.id
                        );

                    if (
                        member.roles.cache.has(
                            E.MEMBER_ROLE_ID
                        )
                    ) {
                        return i.editReply(
                            "Чи дүрмийг аль хэдийн зөвшөөрсөн байна."
                        );
                    }

                    const role =
                        await i.guild.roles.fetch(
                            E.MEMBER_ROLE_ID
                        );

                    if (
                        !role?.editable ||
                        role.permissions.has(
                            PermissionFlagsBits.Administrator
                        ) ||
                        role.permissions.has(
                            PermissionFlagsBits.ManageGuild
                        ) ||
                        role.permissions.has(
                            PermissionFlagsBits.ManageRoles
                        )
                    ) {
                        return i.editReply(
                            "Role тохиргоог админ шалгах шаардлагатай."
                        );
                    }

                    await member.roles.add(
                        role,
                        "AIM rules accepted"
                    );

                    await i.editReply(
                        "✅ Дүрэм зөвшөөрлөө. AIM-д тавтай морил!"
                    );

                    await log(
                        "✅ Дүрэм зөвшөөрсөн",
                        `${i.user.tag} (${i.user.id})`
                    );

                    return;
                }

                // INTRODUCTION BUTTON

                if (
                    ["aim:intro", "aim:edit"]
                        .includes(i.customId)
                ) {
                    if (
                        i.customId === "aim:edit" &&
                        !state.intro[i.user.id]
                    ) {
                        return privateReply(
                            i,
                            "Эхлээд танилцуулгаа үүсгээрэй."
                        );
                    }

                    return i.showModal(
                        modal(
                            !!state.intro[i.user.id],
                            i.user.id
                        )
                    );
                }

                // DELETE INTRODUCTION

                if (i.customId === "aim:delete") {

                    await i.deferReply({
                        flags: MessageFlags.Ephemeral
                    });

                    await serial(async () => {

                        const old =
                            state.intro[i.user.id];

                        if (!old) {
                            return i.editReply(
                                "Танилцуулга байхгүй."
                            );
                        }

                        const c = await channel(
                            E.INTRO_CHANNEL_ID
                        );

                        try {
                            await c.messages.delete(
                                old.messageId
                            );
                        } catch (error) {
                            if (error.code !== 10008) {
                                throw error;
                            }
                        }

                        delete state.intro[i.user.id];

                        await save();

                        await i.editReply(
                            "Танилцуулгыг устгалаа."
                        );
                    });

                    return;
                }
            }

            // INTRODUCTION SUBMIT

            if (
                i.isModalSubmit() &&
                i.customId === "aim:submit"
            ) {

                await i.deferReply({
                    flags: MessageFlags.Ephemeral
                });

                await serial(async () => {

                    const values = Object.fromEntries(
                        fields.map(([id]) => [
                            id,
                            i.fields
                                .getTextInputValue(id)
                                .trim()
                        ])
                    );

                    if (!values.nick) {
                        return i.editReply(
                            "Nickname хоосон байж болохгүй."
                        );
                    }

                    const c = await channel(
                        E.INTRO_CHANNEL_ID
                    );

                    const old =
                        state.intro[i.user.id];

                    let message = old
                        ? await c.messages
                            .fetch(old.messageId)
                            .catch(() => null)
                        : null;

                    const payload = {
                        embeds: [
                            introEmbed(i, values)
                        ]
                    };

                    if (message) {
                        await message.edit(payload);
                    } else {
                        message = await c.send(payload);
                    }

                    state.intro[i.user.id] = {
                        messageId: message.id,
                        values
                    };

                    await save();

                    if (!old) {
                        await c.send({
                            content:
                                `<@${i.user.id}> ${pick(thanks)}`,
                            allowedMentions: {
                                users: [i.user.id]
                            }
                        });
                    }

                    sticky();

                    await i.editReply(
                        "✅ Танилцуулга хадгалагдлаа."
                    );
                });

                return;
            }

            // SLASH COMMAND HANDLER

            if (!i.isChatInputCommand()) return;

            const cmd = i.commandName;

            if (cmd === "help") {
                return privateReply(
                    i,
                    commands.map(c =>
                        `/${c.name} — ${c.description}`
                    ).join("\n")
                );
            }

            if (cmd === "stats") {
                return privateReply(
                    i,
                    `👥 Серверийн гишүүд: ${i.guild.memberCount}`
                );
            }

            if (cmd === "edit-intro") {

                if (!state.intro[i.user.id]) {
                    return privateReply(
                        i,
                        "Эхлээд танилцуулгаа үүсгээрэй."
                    );
                }

                return i.showModal(
                    modal(true, i.user.id)
                );
            }

            // ADMIN PERMISSION

            if (
                !i.memberPermissions?.has(
                    PermissionFlagsBits.ManageGuild
                )
            ) {
                return privateReply(
                    i,
                    "Эрх хүрэлцэхгүй байна."
                );
            }

            if (
                i.channelId !== E.CONTROL_CHANNEL_ID
            ) {
                return privateReply(
                    i,
                    `Энэ командыг <#${E.CONTROL_CHANNEL_ID}> сувагт ашиглана.`
                );
            }

            await i.deferReply({
                flags: MessageFlags.Ephemeral
            });

            // STATUS

            if (cmd === "status") {
                return i.editReply(
                    `🟢 Online | Ping: ${client.ws.ping}ms`
                );
            }

            // TEST WELCOME

            if (cmd === "test-welcome") {
                await welcome(
                    await i.guild.members.fetch(
                        i.user.id
                    )
                );
            } else {

                // SETUP PANELS

                await serial(async () => {

                    if (
                        ["setup-rules", "setup-all"]
                            .includes(cmd)
                    ) {
                        await panel(
                            "rules",
                            E.RULES_CHANNEL_ID,
                            rules()
                        );
                    }

                    if (
                        ["setup-intro", "setup-all"]
                            .includes(cmd)
                    ) {
                        await panel(
                            "intro",
                            E.INTRO_CHANNEL_ID,
                            introPanel()
                        );
                    }
                });
            }

            await i.editReply(
                "✅ Амжилттай."
            );

        } catch (error) {

            console.error(error);

            const message =
                "Алдаа гарлаа. Bot-ийн console болон permission тохиргоог шалгана уу.";

            try {
                if (i.deferred || i.replied) {
                    await i.editReply(message);
                } else {
                    await privateReply(i, message);
                }
            } catch {}
        }
    }
);

// ==============================
// ERROR HANDLING
// ==============================

client.on("error", console.error);

process.on("unhandledRejection", error => {
    console.error("Unhandled rejection:", error);
});

// ==============================
// START BOT
// ==============================

(async () => {

    try {
        state = JSON.parse(
            await fs.readFile(file, "utf8")
        );
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    await client.login(E.DISCORD_TOKEN);

})().catch(error => {
    console.error(error);
    process.exit(1);
});
