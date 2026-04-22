import java.sql.*;
public class TestDB {
    public static void main(String[] args) throws Exception {
        Connection conn = DriverManager.getConnection("jdbc:mysql://localhost:3306/hoc_tap_suot_doi?useSSL=false&allowPublicKeyRetrieval=true", "root", "root");
        System.out.println("Connected");
        Statement stmt = conn.createStatement();
        try {
            ResultSet rs = stmt.executeQuery("SELECT c.* FROM tin_nhan_chat c JOIN nguoi_dung s ON c.nguoi_gui_id = s.id WHERE (c.nguoi_gui_id = 4 AND c.nguoi_nhan_id IS NULL) OR (c.nguoi_nhan_id = 4 AND s.vai_tro LIKE '%ADMIN%') ORDER BY c.ngay_tao ASC");
            System.out.println("Query Success. Columns:");
            ResultSetMetaData metadata = rs.getMetaData();
            for(int i=1; i<=metadata.getColumnCount(); i++) {
                System.out.println(metadata.getColumnName(i));
            }
        } catch(Exception e) {
            e.printStackTrace();
        }
    }
}
