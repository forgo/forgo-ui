/**
 * theme-stage.js — a page of components to see a theme on, for the landing page
 * and the studio (docs only).   buildStage(element)
 */
const HTML = `
<forgo-card heading="Autumn sale"><div class="st-col">
  <forgo-input aria-label="Name" value="Autumn sale"></forgo-input>
  <div class="st-pair">
    <forgo-select aria-label="Discount" value="20" search="false"><option value="10">10% off</option><option value="20">20% off</option><option value="30">30% off</option></forgo-select>
    <forgo-date-picker aria-label="Ends" value="2026-10-31" format="d MMM"></forgo-date-picker>
  </div>
  <forgo-multiselect aria-label="Shops" value="lisbon,oslo"><option value="lisbon">Lisbon</option><option value="oslo">Oslo</option><option value="kyoto">Kyoto</option></forgo-multiselect>
  <forgo-switch checked>Email customers</forgo-switch>
  <div class="st-row"><forgo-button variant="solid" intent="accent">Publish</forgo-button><forgo-button>Save draft</forgo-button><forgo-button variant="ghost" intent="danger">Delete</forgo-button></div>
</div></forgo-card>
<forgo-card heading="€12,480"><forgo-segmented slot="actions" aria-label="Period" values="Day,Week,Month" value="Week"></forgo-segmented><div class="st-col">
  <div class="st-bars" aria-hidden="true"><i style="height:52%"></i><i style="height:68%"></i><i style="height:44%"></i><i style="height:86%"></i><i style="height:100%"></i><i style="height:72%"></i><i style="height:58%"></i></div>
  <forgo-progress aria-label="Goal" value="72" show-value></forgo-progress>
  <forgo-tabs-line aria-label="Orders" value="all" justify="left" intent="accent"><forgo-tab value="all">All</forgo-tab><forgo-tab value="open">Open</forgo-tab><forgo-tab value="sent">Sent</forgo-tab></forgo-tabs-line>
  <div class="st-lines"><span>Ada</span><forgo-badge intent="success">Paid</forgo-badge><span>Linus</span><forgo-badge intent="warn">Waiting</forgo-badge><span>Grace</span><forgo-badge intent="danger">Refunded</forgo-badge></div>
</div></forgo-card>
<forgo-card><div class="st-col">
  <forgo-alert intent="accent" heading="Two people are here">Grace is editing the prices.</forgo-alert>
  <forgo-toolbar aria-label="Text" variant="soft"><forgo-icon-button toggle pressed icon="bold" label="Bold"></forgo-icon-button><forgo-icon-button toggle icon="italic" label="Italic"></forgo-icon-button><hr><forgo-icon-button icon="undo" label="Undo"></forgo-icon-button></forgo-toolbar>
  <forgo-textarea aria-label="Note" rows="2" value="Warm colors, short words."></forgo-textarea>
  <forgo-radio-group aria-label="Roast" value="medium" orientation="horizontal"><option value="light">Light</option><option value="medium">Medium</option><option value="dark">Dark</option></forgo-radio-group>
  <forgo-slider aria-label="Volume" value="64" show-value></forgo-slider>
  <div class="st-row"><forgo-checkbox checked>Free shipping</forgo-checkbox><forgo-menu placement="bottom-start"><forgo-button>More</forgo-button><forgo-menu-item icon="pencil">Rename</forgo-menu-item><forgo-menu-item icon="copy">Duplicate</forgo-menu-item></forgo-menu></div>
</div></forgo-card>
<forgo-card heading="Invite people" class="st-wide"><forgo-badge slot="actions" count="4" label="invited"></forgo-badge><div class="st-col">
  <div class="st-form">
    <forgo-form-field label="Email"><forgo-input type="email" placeholder="ada@example.com"></forgo-input></forgo-form-field>
    <forgo-form-field label="Role"><forgo-combobox value="Can edit and publish everything"><option>Can look</option><option>Can comment</option><option>Can edit and publish everything</option></forgo-combobox></forgo-form-field>
    <forgo-form-field label="Seats"><forgo-number-field value="3"></forgo-number-field></forgo-form-field>
  </div>
  <p class="st-hint">They get an email with a link that works for seven days.</p>
  <div class="st-list">
    <span>Augusta Ada King, Countess of Lovelace</span><small>Joined 3 March</small><span><forgo-badge size="sm">Owner</forgo-badge></span>
    <span>Grace Hopper</span><small>Joined yesterday</small><span><forgo-badge size="sm" intent="accent">Editor</forgo-badge></span>
    <span>Linus</span><small>Hasn’t answered</small><span><forgo-badge size="sm" intent="warn">Invited</forgo-badge></span>
    <span>Radia Perlman</span><small>Joined 12 April</small><span><forgo-badge size="sm">Reader</forgo-badge></span>
  </div>
</div></forgo-card>
<forgo-card heading="Order 1042"><forgo-badge slot="actions" intent="success">Paid</forgo-badge><div class="st-col">
  <forgo-breadcrumbs><a href="#stage">Shop</a><a href="#stage">Orders</a><span>1042</span></forgo-breadcrumbs>
  <forgo-steps current="2" orientation="vertical" aria-label="Order 1042"><forgo-step heading="Ordered">Tuesday, 9:12</forgo-step><forgo-step heading="In the oven">Ready around noon</forgo-step><forgo-step heading="On its way"></forgo-step></forgo-steps>
  <div class="st-row"><forgo-avatar-group size="sm" max="3" aria-label="Bakers"><forgo-avatar name="Ada Lovelace"></forgo-avatar><forgo-avatar name="Grace Hopper"></forgo-avatar><forgo-avatar name="Radia Perlman"></forgo-avatar><forgo-avatar name="Alan Turing"></forgo-avatar></forgo-avatar-group><forgo-button size="sm" loading>Sending</forgo-button></div>
</div></forgo-card>
<forgo-card heading="Pick up"><div class="st-col"><forgo-calendar variant="ghost" value="2026-10-08" locale="en-US" aria-label="Pick up on" style="margin-inline: auto"></forgo-calendar></div></forgo-card>
<forgo-card heading="Shop"><div class="st-col">
  <forgo-nav aria-label="Shop"><a href="#stage" aria-current="page">Orders</a><a href="#stage">Products</a><a href="#stage">People</a></forgo-nav>
  <forgo-tree aria-label="Files"><forgo-tree-item expanded>Recipes<forgo-tree-item selected>Sourdough</forgo-tree-item><forgo-tree-item>Focaccia</forgo-tree-item></forgo-tree-item></forgo-tree>
  <forgo-pagination pages="9" page="3" size="sm"></forgo-pagination>
</div></forgo-card>`;

export function buildStage(element) {
  element.classList.add('st');
  element.innerHTML = HTML; // tenet-ok: a constant
}
