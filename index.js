function IndexController() {
  Controller.call(this);
}

IndexController.prototype = Object.create(Controller.prototype);
IndexController.prototype.constructor = IndexController;

IndexController.prototype.load = function () {
  this.data = {
    tabs: [
      { title: "诊断", id: "debug", url: "static" },
      { title: "主页", id: "home", url: "https://mycomic.com/cn" },
      { title: "最新上架", id: "new", url: "https://mycomic.com/cn/comics?sort=-id&page={0}" },
      { title: "最近更新", id: "update", url: "https://mycomic.com/cn/comics?sort=-update&page={0}" },
      { title: "最高人气", id: "popular", url: "https://mycomic.com/cn/comics?sort=-views&page={0}" }
    ]
  };
};

module.exports = IndexController;
